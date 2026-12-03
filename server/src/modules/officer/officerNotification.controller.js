const { db, randomUUID, notify, fail, ok, rows, tx, note, audit, history, complaint, select, reviewSelect } = require("./officerOperations.shared");

const listNotifications = async(req,res)=>ok(res,await rows(db,'SELECT id,complaint_id AS complaintId,title,message,notification_type AS type,is_read AS isRead,created_at AS createdAt FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 200',[req.user.id]));

const readNotification = async(req,res)=>{const [r]=await db.execute('UPDATE notifications SET is_read=1,read_at=COALESCE(read_at,UTC_TIMESTAMP()) WHERE id=? AND user_id=?',[req.params.id,req.user.id]);if(!r.affectedRows)fail(404,'Notification not found');ok(res,{id:req.params.id,isRead:true});};

module.exports = { listNotifications, readNotification };
