const {
    db,
    randomUUID,
    fail,
    rows,
    tx,
    visible,
    complaint,
    note,
    transition,
    audit
} = require("../modules/admin/adminOperations.shared");

const {
    hasDepartmentScope
} = require("../middleware/scope.middleware");


// Validate assignment ownership
async function assignment(c, id, u, lock = false) {
    const [a] = await rows(
        c,
        'SELECT * FROM assignments WHERE id=? AND admin_id=?',
        [id, u]
    );

    if (!a) fail(404, 'Assignment not found');

    const p = await complaint(c, a.complaint_id, u, lock);

    const [fresh] = await rows(
        c,
        `SELECT * FROM assignments
         WHERE id=? AND admin_id=?
         ${lock ? ' FOR UPDATE' : ''}`,
        [id, u]
    );

    if (!fresh) fail(404, 'Assignment not found');

    return [fresh, p];
}


// Assign worker to complaint
async function assignWorker(u, complaintId, body) {
    const b = body || {};
    const id = randomUUID();

    if (typeof b.workerId !== 'string' || !b.workerId.trim()) {
        fail(400, 'Worker ID required');
    }

    // Optional deadline
    let due = null;

    if (b.dueAt != null) {
        if (
            typeof b.dueAt !== 'string' ||
            !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?Z$/.test(b.dueAt) ||
            !Number.isFinite(Date.parse(b.dueAt)) ||
            Date.parse(b.dueAt) <= Date.now()
        ) {
            fail(400, 'Optional dueAt must be a future UTC timestamp');
        }

        due = new Date(b.dueAt)
            .toISOString()
            .slice(0, 19)
            .replace('T', ' ');
    }

    await tx(async c => {

        // Retrieve and lock complaint
        const p = await complaint(c, complaintId, u, true);

        // Central Admin authorization
        // No mandatory department or ward scope
        if (!(await hasDepartmentScope(c, u, p.department_id))) {
            fail(403, 'Admin or complaint department is inactive');
        }

        // Validate complaint status
        if (!['Submitted', 'Returned'].includes(p.status)) {
            fail(409, 'Complaint not assignable');
        }

        // Prevent assigning a linked duplicate independently
        if (p.master_id) {
            fail(409, 'Assign the master complaint instead');
        }

        // Retrieve and lock selected worker
        const [w] = await rows(
            c,
            `SELECT * FROM workers
             WHERE id=? AND admin_id=?
             FOR UPDATE`,
            [b.workerId, u]
        );

        // Validate worker department and availability
        if (
            !w ||
            w.department_id !== p.department_id ||
            !w.active ||
            w.availability !== 'Available'
        ) {
            fail(409, 'Worker not available for this complaint');
        }

        // Prevent multiple active assignments
        const activeAssignments = await rows(
            c,
            `SELECT id FROM assignments
             WHERE worker_id=?
             AND status IN ('Assigned','In progress')`,
            [w.id]
        );

        if (activeAssignments.length) {
            fail(409, 'Worker already assigned');
        }

        // Prevent multiple active assignments for a complaint
        const complaintAssignments = await rows(
            c,
            `SELECT id FROM assignments
             WHERE complaint_id=?
             AND status IN ('Assigned','In progress')`,
            [p.id]
        );

        if (complaintAssignments.length) {
            fail(409, 'Complaint already has an active assignment');
        }

        // Create assignment
        await c.execute(
            `INSERT INTO assignments
             (
                id,
                complaint_id,
                admin_id,
                worker_id,
                instructions,
                due_at
             )
             VALUES (?,?,?,?,?,?)`,
            [
                id,
                p.id,
                u,
                w.id,
                note(b.instructions, 2000),
                due
            ]
        );

        // Mark worker as busy
        await c.execute(
            "UPDATE workers SET availability='Busy' WHERE id=?",
            [w.id]
        );

        // Assign complaint to Central Admin
        await c.execute(
            'UPDATE complaints SET admin_id=? WHERE id=?',
            [u, p.id]
        );

        // Update complaint status and notify citizens
        await transition(
            c,
            p,
            u,
            'Assigned',
            'A field worker has been assigned.'
        );

        // Record audit log
        await audit(c, u, 'WORKER_ASSIGNED', p.id);
    });

    return {
        id,
        status: 'Assigned'
    };
}


// Retrieve all assignments
async function listAssignments(u) {
    return rows(
        db,
        `SELECT a.*
         FROM assignments a
         JOIN complaints c ON c.id=a.complaint_id
         WHERE a.admin_id=?
         AND ${visible}
         ORDER BY a.assigned_at DESC
         LIMIT 200`,
        [u, u, u]
    );
}


// Retrieve individual assignment
async function getAssignment(u, id) {
    return (await assignment(db, id, u))[0];
}


// Update assignment status
async function changeAssignment(u, id, action, body) {
    const b = body || {};

    const status = await tx(async c => {

        const [a, p] = await assignment(c, id, u, true);

        // Start repair
        if (action === 'start') {

            if (
                a.status !== 'Assigned' ||
                p.status !== 'Assigned'
            ) {
                fail(409, 'Assignment cannot start');
            }

            await c.execute(
                `UPDATE assignments
                 SET status='In progress',
                     started_at=UTC_TIMESTAMP()
                 WHERE id=?`,
                [a.id]
            );

            await transition(
                c,
                p,
                u,
                'In progress',
                'Repair work has started.'
            );

            return 'In progress';
        }

        // Cancel assignment
        if (action === 'cancel') {

            if (
                a.status !== 'Assigned' ||
                p.status !== 'Assigned'
            ) {
                fail(409, 'Only unstarted assignments can be cancelled');
            }

            const n = note(b.note, 500, true);

            await c.execute(
                "UPDATE assignments SET status='Cancelled' WHERE id=?",
                [a.id]
            );

            await c.execute(
                "UPDATE workers SET availability='Available' WHERE id=?",
                [a.worker_id]
            );

            await c.execute(
                'UPDATE complaints SET admin_id=NULL WHERE id=?',
                [p.id]
            );

            await transition(
                c,
                p,
                u,
                'Submitted',
                n
            );

            return 'Submitted';
        }

        // Update repair progress
        if (
            a.status !== 'In progress' ||
            p.status !== 'In progress'
        ) {
            fail(409, 'Repair not in progress');
        }

        await transition(
            c,
            p,
            u,
            'In progress',
            note(b.note, 1000, true)
        );

        return 'In progress';
    });

    return { id, status };
}


module.exports = {
    assignWorker,
    listAssignments,
    getAssignment,
    changeAssignment
};