const { tx, fail, ok, complaint, note, notify, audit } = require('./officerOperations.shared');
const { hasRoutingScope } = require('../../middleware/scope.middleware');
async function sendAdminMessage(req,res) {
    const message = note(req.body?.message,1000,true);
    const result = await tx(async c => {
        const p = await complaint(c,req.params.id,true);
        if (p.master_id !== null || ['Resolved','Closed','Rejected'].includes(p.status)) fail(409,'Complaint is not an active master complaint');
        if (!p.admin_id || !await hasRoutingScope(c,p.admin_id,p.department_id,p.ward_id)) fail(409,'No active assigned administrator in scope');
        await notify(c,p.admin_id,p.id,'Officer message',message,'OFFICER_ADMIN_MESSAGE');
        await audit(c,req.user.id,'OFFICER_ADMIN_MESSAGE','COMPLAINT',p.id,{recipientId:p.admin_id});
        return {complaintId:p.id,sent:true};
    });
    ok(res,result,201);
}
module.exports = { sendAdminMessage };
