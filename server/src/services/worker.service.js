const { db, randomUUID, fail, rows, tx, note } = require('../modules/admin/adminOperations.shared');
const { hasDepartmentScope } = require('../middleware/scope.middleware');

const workerSelect = 'SELECT id,department_id AS departmentId,full_name AS fullName,phone,specialization,availability,active FROM workers';

async function listWorkers(adminId) {
    return rows(db, workerSelect + ' WHERE admin_id=? ORDER BY full_name LIMIT 200', [adminId]);
}

async function getWorker(adminId, workerId) {
    const [worker] = await rows(db, workerSelect + ' WHERE admin_id=? AND id=?', [adminId, workerId]);
    if (!worker) fail(404, 'Worker not found');
    return worker;
}

async function createWorker(adminId, body) {
    const b = body || {};
    const id = randomUUID();
    const name = note(b.fullName, 100, true);
    const phone = note(b.phone, 20, true);
    const specialization = note(b.specialization, 100);
    if (!Number.isInteger(b.departmentId) || !/^\+?[0-9 ()-]{7,20}$/.test(phone)) {
        fail(400, 'Invalid department or phone');
    }
    await tx(async c => {
        if (!(await hasDepartmentScope(c, adminId, b.departmentId))) fail(403, 'Department outside scope');
        await c.execute('INSERT INTO workers (id,admin_id,department_id,full_name,phone,specialization) VALUES (?,?,?,?,?,?)', [id, adminId, b.departmentId, name, phone, specialization]);
    });
    return { id, fullName: name, availability: 'Available' };
}

async function editWorker(adminId, workerId, body) {
    const b = body || {};
    await tx(async c => {
        const [w] = await rows(c, 'SELECT * FROM workers WHERE id=? AND admin_id=? FOR UPDATE', [workerId, adminId]);
        if (!w) fail(404, 'Worker not found');
        const availability = b.availability ?? w.availability;
        const active = b.active ?? !!w.active;
        if (!['Available', 'On leave', 'Busy'].includes(availability) || typeof active !== 'boolean') fail(400, 'Invalid status');
        const busy = (await rows(c, "SELECT id FROM assignments WHERE worker_id=? AND status IN ('Assigned','In progress')", [w.id])).length > 0;
        if (busy && (!active || availability !== 'Busy')) fail(409, 'Worker has active assignment');
        if (!busy && availability === 'Busy') fail(409, 'Busy status is managed by assignments');
        const phone = note(b.phone ?? w.phone, 20, true);
        if (!/^\+?[0-9 ()-]{7,20}$/.test(phone)) fail(400, 'Invalid phone');
        await c.execute('UPDATE workers SET full_name=?,phone=?,specialization=?,availability=?,active=? WHERE id=?', [note(b.fullName ?? w.full_name, 100, true), phone, note(b.specialization ?? w.specialization, 100), availability, active, w.id]);
    });
    return { id: workerId };
}

module.exports = { listWorkers, getWorker, createWorker, editWorker };
