const { db, randomUUID, notify, fail, ok, rows, tx, note, audit, history, complaint, select, reviewSelect } = require("./officerOperations.shared");
const { hasRoutingScope } = require('../../middleware/scope.middleware');

const listComplaints = async(req,res)=>{const q=req.query,where=['c.master_id IS NULL'],p=[];if(q.status!==undefined){if(!['Submitted','Assigned','In progress','Awaiting approval','Returned','Resolved','Closed','Rejected'].includes(q.status))fail(400,'Invalid status');where.push('c.status=?');p.push(q.status);}if(q.overdue!==undefined)fail(400,'Overdue filter removed; use pending=true');if(q.pending!==undefined){if(!['true','false'].includes(q.pending))fail(400,'Invalid pending filter');if(q.pending==='true')where.push("c.status NOT IN ('Resolved','Closed','Rejected')");else where.push("c.status IN ('Resolved','Closed','Rejected')");}if(q.unrouted==='true')where.push('c.ward_id IS NULL');ok(res,await rows(db,`${select} WHERE ${where.join(' AND ')} ORDER BY FIELD(c.priority,'Critical','High','Medium','Low'),c.created_at,c.id LIMIT 200`,p));};

const getComplaint = async(req,res)=>{const [p]=await rows(db,select+' WHERE c.id=?',[req.params.id]);if(!p)fail(404,'Complaint not found');ok(res,p);};

const getHistory = async(req,res)=>{const p=await complaint(db,req.params.id);ok(res,await rows(db,'SELECT id,from_status AS fromStatus,to_status AS status,note,created_at AS at FROM complaint_status_history WHERE complaint_id IN (?,?) ORDER BY created_at,id',[p.id,p.master_id??p.id]));};

const getEvidence = async(req,res)=>{const p=await complaint(db,req.params.id);ok(res,await rows(db,'SELECT id,assignment_id AS assignmentId,media_id AS mediaId,evidence_type AS type,note,uploaded_at AS uploadedAt FROM complaint_evidence WHERE complaint_id=? ORDER BY uploaded_at',[p.master_id??p.id]));};

const routeComplaint = async (req, res) => {
    const b = req.body || {};
    const u = req.user.id;
    const n = note(b.reason, 500, true);

    if (
        (b.wardId != null && !Number.isInteger(b.wardId)) ||
        (b.adminId != null && typeof b.adminId !== 'string')
    ) {
        fail(400, 'Invalid ward or Admin');
    }

    await tx(async c => {
        const p = await complaint(c, req.params.id, true);

        if (
            p.master_id ||
            !['Submitted', 'Returned'].includes(p.status)
        ) {
            fail(409, 'Complaint cannot be routed at this stage');
        }

        const activeAssignments = await rows(
            c,
            `SELECT id FROM assignments
             WHERE complaint_id = ?
             AND status IN ('Assigned', 'In progress')
             FOR UPDATE`,
            [p.id]
        );

        if (activeAssignments.length) {
            fail(409, 'Active assignment exists');
        }

        // Preserve existing values when fields are omitted.
        const wardId = b.wardId === undefined
            ? p.ward_id
            : b.wardId;

        const adminId = b.adminId === undefined
            ? p.admin_id
            : b.adminId;

        // Validate ward only when provided.
        if (wardId != null) {
            const wards = await rows(
                c,
                'SELECT id FROM wards WHERE id=? AND active=1 FOR UPDATE',
                [wardId]
            );

            if (!wards.length) {
                fail(400, 'Invalid ward');
            }
        }

        // Validate Central Admin authorization.
        if (
            adminId != null &&
            !(await hasRoutingScope(
                c,
                adminId,
                p.department_id,
                wardId
            ))
        ) {
            fail(409, 'Admin unavailable for routing');
        }

        await c.execute(
            `UPDATE complaints
             SET ward_id=?,
                 admin_id=?,
                 version=version+1
             WHERE id=?`,
            [wardId, adminId, p.id]
        );

        await history(
            c,
            p,
            u,
            p.status,
            'Officer routed complaint: ' + n
        );

        if (adminId) {
            await notify(
                c,
                adminId,
                p.id,
                'Complaint routed',
                'A complaint has been routed to you.',
                'ROUTED'
            );
        }

        await audit(
            c,
            u,
            'COMPLAINT_ROUTED',
            'COMPLAINT',
            p.id,
            {
                wardId,
                adminId,
                reason: n
            }
        );

        ok(res, {
            id: p.id,
            wardId,
            adminId
        });
    });
};

module.exports = { listComplaints, getComplaint, getHistory, getEvidence, routeComplaint };
