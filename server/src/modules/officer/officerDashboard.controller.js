const { db, randomUUID, notify, fail, ok, rows, tx, note, audit, history, complaint, select, reviewSelect } = require("./officerOperations.shared");

const dashboard = async(req,res)=>{const [r]=await rows(db,`SELECT COUNT(*) total,COALESCE(SUM(status='Submitted'),0) submitted,COALESCE(SUM(priority='Critical' AND status NOT IN ('Resolved','Closed','Rejected')),0) critical,COALESCE(SUM(status='In progress'),0) inProgress,COALESCE(SUM(status='Awaiting approval'),0) awaitingApproval,COALESCE(SUM(status='Returned'),0) returned,COALESCE(SUM(status IN ('Resolved','Closed')),0) resolved,COALESCE(SUM(ward_id IS NULL),0) unrouted,COALESCE(SUM(deadline<UTC_TIMESTAMP() AND status NOT IN ('Resolved','Closed','Rejected')),0) overdue FROM complaints WHERE master_id IS NULL`);ok(res,Object.fromEntries(Object.entries(r).map(([k,v])=>[k,Number(v)])));};

const analytics = async(req,res)=>{const byDepartment=await rows(db,`SELECT d.id,d.name,COUNT(c.id) total,COALESCE(SUM(c.status IN ('Resolved','Closed')),0) resolved FROM departments d LEFT JOIN complaints c ON c.department_id=d.id AND c.master_id IS NULL GROUP BY d.id,d.name ORDER BY d.name`);const byPriority=await rows(db,'SELECT priority,COUNT(*) total FROM complaints WHERE master_id IS NULL GROUP BY priority');ok(res,{byDepartment,byPriority});};

const auditLogs = async(req,res)=>ok(res,await rows(db,'SELECT id,actor_id AS actorId,action,target_type AS targetType,target_id AS targetId,metadata,created_at AS createdAt FROM audit_logs ORDER BY created_at DESC,id DESC LIMIT 200'));

module.exports = { dashboard, analytics, auditLogs };
