const { db, rows, ok, fail, visible } = require('./adminOperations.shared');

// Only an accessible master complaint explicitly assigned to this admin
// permits access to the reporting citizen's minimal identity.
async function getComplaintCitizen(req, res) {
    const adminId = req.user.id;
    const [record] = await rows(db, `SELECT c.id AS complaintId,
        u.full_name AS fullName, u.language AS language
        FROM complaints c JOIN users u ON u.id=c.citizen_id
        JOIN roles r ON r.id=u.role_id
        WHERE c.id=? AND ${visible} AND c.admin_id=?
        AND r.role_name='citizen'`,
        [req.params.id, adminId, adminId, adminId]);
    if (!record) fail(404, 'Complaint citizen not found in your scope');
    res.set('Cache-Control', 'private, no-store');
    ok(res, record);
}
module.exports = { getComplaintCitizen };
