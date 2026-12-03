const { db, randomUUID, notify, fail, ok, handle, rows, tx, scope, visible, select, complaint, note, transition, audit } = require("./adminOperations.shared");
const { activeScope } = require('../../middleware/scope.middleware');

const listScopes = async (req, res) => {
    const data = await rows(
        db,
        `SELECT
            id AS departmentId,
            name AS department,
            NULL AS wardId,
            'All wards' AS ward
         FROM departments
         WHERE active = 1
         ORDER BY name`
    );

    return ok(res, data);
};
const listComplaints = async(req,res)=>{const u=req.user.id;ok(res,await rows(db,`${select} WHERE ${visible} ORDER BY FIELD(c.priority,'Critical','High','Medium','Low'),c.created_at,c.id LIMIT 200`,[u,u]));};
const getMap = async(req,res)=>{const u=req.user.id;ok(res,await rows(db,`${select} WHERE ${visible} AND c.latitude IS NOT NULL AND c.longitude IS NOT NULL LIMIT 200`,[u,u]));};
const getComplaint = async(req,res)=>{const u=req.user.id;const [r]=await rows(db,`${select} WHERE c.id=? AND ${visible}`,[req.params.id,u,u]);if(!r)fail(404,'Complaint not found');ok(res,r);};
const getHistory = async(req,res)=>{await complaint(db,req.params.id,req.user.id);ok(res,await rows(db,'SELECT id,from_status AS fromStatus,to_status AS status,note,created_at AS at FROM complaint_status_history WHERE complaint_id=? ORDER BY created_at,id',[req.params.id]));};
module.exports = { listScopes, listComplaints, getMap, getComplaint, getHistory };
