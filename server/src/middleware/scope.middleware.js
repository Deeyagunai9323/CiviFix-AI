// Shared authorization predicates and transaction-aware scope checks.
// SQL aliases are fixed; all user-supplied values are bound parameters.
const activeScope = 's.active=1 AND w.active=1 AND d.active=1';
const scope = `EXISTS (SELECT 1 FROM admin_scopes s JOIN wards w ON w.id=s.ward_id JOIN departments d ON d.id=s.department_id WHERE s.admin_id=? AND s.department_id=c.department_id AND s.ward_id=c.ward_id AND ${activeScope})`;
const visible = `${scope} AND (c.admin_id IS NULL OR c.admin_id=?) AND c.master_id IS NULL`;

// Call on the same transaction connection as the protected write.
async function hasDepartmentScope(connection, adminId, departmentId) {
    const [records] = await connection.execute(`SELECT s.id FROM admin_scopes s JOIN wards w ON w.id=s.ward_id JOIN departments d ON d.id=s.department_id WHERE s.admin_id=? AND s.department_id=? AND ${activeScope} FOR UPDATE`, [adminId, departmentId]);
    return records.length > 0;
}

async function hasRoutingScope(connection, adminId, departmentId, wardId) {
    // Caller already verifies that the target ward is active.
    const [records] = await connection.execute("SELECT s.id FROM admin_scopes s JOIN users u ON u.id=s.admin_id JOIN roles r ON r.id=u.role_id JOIN departments d ON d.id=s.department_id WHERE s.admin_id=? AND s.department_id=? AND s.ward_id=? AND s.active=1 AND u.active=1 AND d.active=1 AND r.role_name='admin' FOR UPDATE", [adminId, departmentId, wardId]);
    return records.length > 0;
}

module.exports = { activeScope, scope, visible, hasDepartmentScope, hasRoutingScope };
