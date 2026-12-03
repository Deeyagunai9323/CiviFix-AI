// All status definitions are shared by operational dashboards and analytics.
const ACTIVE = ['Submitted', 'Assigned', 'In progress', 'Awaiting approval', 'Returned'];
const RESOLVED = ['Resolved', 'Closed'];
const PRIORITIES = ['Critical', 'High', 'Medium', 'Low'];
const counters = {
  submitted: ['Submitted'], assigned: ['Assigned'], inProgress: ['In progress'],
  awaitingApproval: ['Awaiting approval'], returned: ['Returned'],
  resolved: RESOLVED, rejected: ['Rejected'], pending: ACTIVE
};
const list = values => values.map(v => `'${v}'`).join(',');
// Alias c is fixed; request parameters are never interpolated here.
const activeSql = `c.status IN (${list(ACTIVE)})`;
const sum = (condition, alias) => `COALESCE(SUM(CASE WHEN ${condition} THEN 1 ELSE 0 END),0) AS ${alias}`;
const metrics = [ 'COUNT(c.id) AS total', ...Object.entries(counters).map(([k,v])=>sum(`c.status IN (${list(v)})`,k)), sum(`c.priority='Critical' AND ${activeSql}`,'critical') ].join(',');
function numbers(row) { return Object.fromEntries(Object.entries(row).map(([k,v])=>[k,Number(v)])); }
function countReports(reports) {
  const result={total:reports.length};
  for(const [key,values] of Object.entries(counters)) result[key]=reports.filter(r=>values.includes(r.status)).length;
  result.critical=reports.filter(r=>r.priority==='Critical'&&ACTIVE.includes(r.status)).length;
  return result;
}
module.exports={ACTIVE,RESOLVED,PRIORITIES,activeSql,sum,metrics,numbers,countReports};
