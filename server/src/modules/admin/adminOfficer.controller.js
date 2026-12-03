const { tx, rows, fail, ok, complaint, note, notify } = require('./adminOperations.shared');
const { hasRoutingScope } = require('../../middleware/scope.middleware');
async function sendOfficerMessage(req,res) {
    const message = note(req.body?.message,1000,true);
    const adminId = req.user.id;
    const result = await tx(async c => {
        const p = await complaint(c,req.params.id,adminId,true);
        if (p.admin_id !== adminId || !await hasRoutingScope(c,adminId,p.department_id,p.ward_id)) fail(404,'Complaint not assigned within your scope');
        if (['Resolved','Closed','Rejected'].includes(p.status)) fail(409,'Complaint is not active');
        const [officer] = await rows(c,"SELECT u.id FROM users u JOIN roles r ON r.id=u.role_id WHERE r.role_name='officer' AND u.active=1 LIMIT 1 FOR UPDATE");
        if (!officer) fail(409,'No active officer available');
        await notify(c,officer.id,p.id,'Administrator message',message,'ADMIN_OFFICER_MESSAGE');
        await c.execute('INSERT INTO audit_logs (actor_id,action,target_type,target_id,metadata) VALUES (?,?,?,?,?)',[adminId,'ADMIN_OFFICER_MESSAGE','COMPLAINT',p.id,JSON.stringify({recipientId:officer.id})]);
        return {complaintId:p.id,sent:true};
    });
    ok(res,result,201);
}
module.exports = { sendOfficerMessage };
