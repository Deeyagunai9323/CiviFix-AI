const {randomUUID}=require('crypto');
async function notify(db,userId,complaintId,title,message,type){await db.execute('INSERT INTO notifications (id,user_id,complaint_id,title,message,notification_type) VALUES (?,?,?,?,?,?)',[randomUUID(),userId,complaintId,title,message,type]);}
module.exports={notify};
