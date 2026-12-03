const {db,ok,rows}=require('./officerOperations.shared');
const {metrics,sum,activeSql,numbers}=require('../../services/dashboard.service');
async function dashboard(req,res) {
  const [r]=await rows(db,`SELECT ${metrics},${sum(`c.ward_id IS NULL AND ${activeSql}`,'unrouted')} FROM complaints c WHERE c.master_id IS NULL`);
  ok(res,numbers(r));
}
async function analytics(req,res) {
  const byDepartment=await rows(db,`SELECT d.id,d.name,${metrics} FROM departments d LEFT JOIN complaints c ON c.department_id=d.id AND c.master_id IS NULL GROUP BY d.id,d.name ORDER BY d.name`);
  const byPriority=await rows(db,`SELECT c.priority,${metrics} FROM complaints c WHERE c.master_id IS NULL GROUP BY c.priority ORDER BY FIELD(c.priority,'Critical','High','Medium','Low')`);
  const normalize=(row,key)=>{const {[key]:label,...rest}=row;return {...numbers(rest),[key]:label};};
  ok(res,{byDepartment:byDepartment.map(r=>normalize(r,'name')),byPriority:byPriority.map(r=>normalize(r,'priority'))});
}
const auditLogs=async(req,res)=>ok(res,await rows(db,'SELECT id,actor_id AS actorId,action,target_type AS targetType,target_id AS targetId,metadata,created_at AS createdAt FROM audit_logs ORDER BY created_at DESC,id DESC LIMIT 200'));
module.exports={dashboard,analytics,auditLogs};
