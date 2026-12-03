const { fail, ok, rows, tx, note, audit, history, complaint, notify } = require('./officerOperations.shared');
const { priorities } = require('../../services/priority.service');
const active = ['Submitted', 'Assigned', 'In progress', 'Awaiting approval', 'Returned'];

async function overridePriority(req, res) {
  const b = req.body || {};
  if (typeof b.priority !== 'string' || !priorities.includes(b.priority)) fail(400, 'Invalid priority');
  const reason = note(b.reason, 500, true);
  const result = await tx(async c => {
    const p = await complaint(c, req.params.id, true);
    if (p.master_id || !active.includes(p.status)) fail(409, 'Only active master complaints can be overridden');
    await c.execute('UPDATE complaints SET priority=?, override_reason=?, version=version+1 WHERE id=?', [b.priority, reason, p.id]);
    const [updated] = await rows(c, 'SELECT id, priority, priority_score AS score, base_score AS baseScore, override_reason AS overrideReason, version, status FROM complaints WHERE id=?', [p.id]);
    await history(c, p, req.user.id, p.status, `Officer changed priority from ${p.priority} to ${b.priority}: ${reason}`);
    await audit(c, req.user.id, 'PRIORITY_OVERRIDDEN', 'COMPLAINT', p.id, { previousPriority: p.priority, priority: b.priority, reason });
    const reports = await rows(c, 'SELECT id, citizen_id FROM complaints WHERE id=? OR master_id=?', [p.id,p.id]);
    for (const report of reports) await notify(c, report.citizen_id, report.id, 'Complaint priority updated', `Officer changed complaint priority to ${b.priority}.`, 'PRIORITY_UPDATED');
    if (p.admin_id) await notify(c, p.admin_id, p.id, 'Complaint priority updated', `Officer changed complaint priority to ${b.priority}.`, 'PRIORITY_UPDATED');
    return updated;
  });
  ok(res, result);
}
module.exports = { overridePriority };
