// Shared authorization predicates and transaction-aware checks.

const activeScope =
    's.active=1 AND w.active=1 AND d.active=1';

// Central Admin authorization
const scope = `EXISTS (
    SELECT 1
    FROM users au
    JOIN roles ar ON ar.id = au.role_id
    WHERE au.id = ?
    AND au.active = 1
    AND ar.role_name = 'admin'
)`;

// Complaint visibility
const visible = `${scope}
    AND (c.admin_id IS NULL OR c.admin_id=?)
    AND c.master_id IS NULL`;

// Central Admin can manage workers in any active department.
async function hasDepartmentScope(
    connection,
    adminId,
    departmentId
) {
    const [records] = await connection.execute(
        `SELECT u.id
         FROM users u
         JOIN roles r ON r.id = u.role_id
         JOIN departments d ON d.id = ?
         WHERE u.id = ?
         AND u.active = 1
         AND r.role_name = 'admin'
         AND d.active = 1
         FOR UPDATE`,
        [departmentId, adminId]
    );

    return records.length > 0;
}

// Existing routing authorization.
// This will be updated during Phase 1.5.
async function hasRoutingScope(
    connection,
    adminId,
    departmentId,
    wardId
) {
    // Verify active Admin and active department.
    const allowed = await hasDepartmentScope(
        connection,
        adminId,
        departmentId
    );

    if (!allowed) {
        return false;
    }

    // Ward assignment is optional.
    if (wardId == null) {
        return true;
    }

    // If a ward is provided, it must be valid and active.
    const [records] = await connection.execute(
        `SELECT id
         FROM wards
         WHERE id = ?
         AND active = 1
         FOR UPDATE`,
        [wardId]
    );

    return records.length > 0;
}

module.exports = {
    activeScope,
    scope,
    visible,
    hasDepartmentScope,
    hasRoutingScope
};