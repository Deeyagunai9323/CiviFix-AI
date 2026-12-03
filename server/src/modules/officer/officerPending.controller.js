const { db, fail, rows } = require('./officerOperations.shared');
const priorities = ['Critical', 'High', 'Medium', 'Low'];
const statuses = ['Submitted', 'Assigned', 'In progress', 'Awaiting approval', 'Returned'];
function integer(value, name, min, max) {
    if (typeof value !== 'string' || !/^\d+$/.test(value)) fail(400, `Invalid ${name}`);
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < min || n > max) fail(400, `Invalid ${name}`);
    return n;
}
async function listPending(req, res) {
    const q = req.query;
    const where = ['c.master_id IS NULL', "c.status IN ('Submitted','Assigned','In progress','Awaiting approval','Returned')"];
    const params = [];
    for (const [key, allowed] of [['priority', priorities], ['status', statuses]]) {
        if (q[key] === undefined) continue;
        if (!allowed.includes(q[key])) fail(400, `Invalid ${key}`);
        where.push(`c.${key}=?`); params.push(q[key]);
    }
    for (const [key, column] of [['departmentId','department_id'],['wardId','ward_id']]) {
        if (q[key] === undefined) continue;
        where.push(`c.${column}=?`); params.push(integer(q[key], key, 1, 4294967295));
    }
    const limit = q.limit === undefined ? 50 : integer(q.limit,'limit',1,100);
    const offset = q.offset === undefined ? 0 : integer(q.offset,'offset',0,1000000);
    const result = await rows(db, `SELECT c.id,c.description,c.address,c.status,c.priority,
        c.priority_score AS score,c.severity,c.created_at AS createdAt,
        c.department_id AS departmentId,d.name AS department,c.ward_id AS wardId,w.ward_name AS ward,
        c.admin_id AS adminId,u.full_name AS adminName,
        GREATEST(0,TIMESTAMPDIFF(SECOND,c.created_at,UTC_TIMESTAMP())) AS ageSeconds
        FROM complaints c JOIN departments d ON d.id=c.department_id
        LEFT JOIN wards w ON w.id=c.ward_id LEFT JOIN users u ON u.id=c.admin_id
        WHERE ${where.join(' AND ')}
        ORDER BY FIELD(c.priority,'Critical','High','Medium','Low'),c.created_at,c.id
        LIMIT ${limit+1} OFFSET ${offset}`, params);
    const data = result.slice(0,limit).map(item => ({...item,ageSeconds:Number(item.ageSeconds),ageMinutes:Math.floor(Number(item.ageSeconds)/60)}));
    return res.status(200).json({success:true,data,pagination:{limit,offset,hasMore:result.length>limit}});
}
module.exports = { listPending };
