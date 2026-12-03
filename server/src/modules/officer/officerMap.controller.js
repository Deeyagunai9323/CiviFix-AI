const { db, fail, rows } = require('./officerOperations.shared');
const priorities = ['Critical', 'High', 'Medium', 'Low'];
const statuses = ['Submitted', 'Assigned', 'In progress', 'Awaiting approval', 'Returned', 'Resolved', 'Closed', 'Rejected'];
function integer(value, name, min, max) {
    if (typeof value !== 'string' || !/^\d+$/.test(value)) fail(400, `Invalid ${name}`);
    const n = Number(value);
    if (!Number.isSafeInteger(n) || n < min || n > max) fail(400, `Invalid ${name}`);
    return n;
}
async function listMap(req, res) {
    const q = req.query;
    const where = ['c.master_id IS NULL', 'c.latitude IS NOT NULL', 'c.longitude IS NOT NULL', 'c.latitude BETWEEN -90 AND 90', 'c.longitude BETWEEN -180 AND 180'];
    const params = [];
    for (const [key, allowed] of [['priority', priorities], ['status', statuses]]) {
        if (q[key] === undefined) continue;
        if (!allowed.includes(q[key])) fail(400, `Invalid ${key}`);
        where.push(`c.${key}=?`); params.push(q[key]);
    }
    for (const [key, column] of [['departmentId','department_id'], ['wardId','ward_id']]) {
        if (q[key] === undefined) continue;
        where.push(`c.${column}=?`); params.push(integer(q[key], key, 1, 4294967295));
    }
    if (q.pending !== undefined) {
        if (!['true','false'].includes(q.pending)) fail(400, 'Invalid pending filter');
        where.push(q.pending === 'true' ? "c.status NOT IN ('Resolved','Closed','Rejected')" : "c.status IN ('Resolved','Closed','Rejected')");
    }
    const limit = q.limit === undefined ? 200 : integer(q.limit,'limit',1,500);
    const offset = q.offset === undefined ? 0 : integer(q.offset,'offset',0,1000000);
    const result = await rows(db, `SELECT c.id,c.description,c.address,c.status,c.priority,c.priority_score AS score,c.severity,
        c.latitude,c.longitude,c.created_at AS createdAt,c.category_id AS categoryId,cat.name AS category,
        c.department_id AS departmentId,d.name AS department,c.ward_id AS wardId,w.ward_name AS ward,
        c.admin_id AS adminId,u.full_name AS adminName
        FROM complaints c JOIN complaint_categories cat ON cat.id=c.category_id JOIN departments d ON d.id=c.department_id
        LEFT JOIN wards w ON w.id=c.ward_id LEFT JOIN users u ON u.id=c.admin_id
        WHERE ${where.join(' AND ')} ORDER BY FIELD(c.priority,'Critical','High','Medium','Low'),c.created_at,c.id
        LIMIT ${limit+1} OFFSET ${offset}`, params);
    const data = result.slice(0,limit).map(item => ({...item,latitude:Number(item.latitude),longitude:Number(item.longitude)}));
    return res.status(200).json({success:true,data,pagination:{limit,offset,hasMore:result.length>limit}});
}
module.exports = { listMap };
