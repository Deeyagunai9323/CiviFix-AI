const { db, randomUUID, notify, fail, ok, handle, rows, tx, scope, visible, select, complaint, note, transition, audit } = require("./adminOperations.shared");

const getDashboard = async(req,res)=>{const u=req.user.id;const [r]=await rows(db,`SELECT COUNT(*) total,COALESCE(SUM(c.priority='Critical'),0) critical,COALESCE(SUM(c.status='Submitted'),0) unassigned,COALESCE(SUM(c.status='In progress'),0) inProgress,COALESCE(SUM(c.status='Awaiting approval'),0) awaitingApproval,COALESCE(SUM(c.status IN ('Resolved','Closed')),0) resolved,COALESCE(SUM(c.deadline<UTC_TIMESTAMP() AND c.status NOT IN ('Resolved','Closed','Rejected')),0) overdue FROM complaints c WHERE ${visible}`,[u,u]);ok(res,Object.fromEntries(Object.entries(r).map(([k,v])=>[k,Number(v)])));};
module.exports = { getDashboard };
