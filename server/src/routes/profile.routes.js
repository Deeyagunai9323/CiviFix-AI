const router = require('express').Router();
const db = require('../config/db');
const { authenticateToken } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/rbac.middleware');
router.use(authenticateToken, authorizeRoles('citizen','admin','officer'));
const wrap = fn => async (req,res,next) => {try {await fn(req,res);} catch(e){next(e);}};
const bad = (res,message) => res.status(400).json({success:false,message});
const ok = (res,data) => res.json({success:true,data});
async function profile(id){const [r]=await db.execute(`SELECT u.id,u.full_name AS fullName,u.email,u.phone,u.address,u.avatar,u.language,r.role_name AS role,u.created_at AS createdAt FROM users u JOIN roles r ON r.id=u.role_id WHERE u.id=? AND u.active=1`,[id]);return r[0];}
router.get('/',wrap(async(req,res)=>ok(res,await profile(req.user.id))));
router.patch('/',wrap(async(req,res)=>{const b=req.body||{}, fields={fullName:'full_name',phone:'phone',address:'address'};const keys=Object.keys(b);if(!keys.length||keys.some(k=>!Object.hasOwn(fields,k)))return bad(res,'Only fullName, phone and address can be updated');const values=[];for(const k of keys){let v=b[k];if(v===null&&k!=='fullName'){values.push(null);continue;}if(typeof v!=='string')return bad(res,'Invalid '+k);v=v.trim();if(k==='fullName'&&(!v||v.length>80)||k==='phone'&&v&&!/^\+?[0-9 ()-]{7,20}$/.test(v)||k==='address'&&v.length>500)return bad(res,'Invalid '+k);values.push(v||null);}await db.execute(`UPDATE users SET ${keys.map(k=>fields[k]+'=?').join(',')} WHERE id=? AND active=1`,[...values,req.user.id]);ok(res,await profile(req.user.id));}));
router.patch('/preferences',wrap(async(req,res)=>{const b=req.body||{};if(Object.keys(b).length!==1||!['en','hi','mr'].includes(b.language))return bad(res,'Language must be en, hi or mr');await db.execute('UPDATE users SET language=? WHERE id=? AND active=1',[b.language,req.user.id]);ok(res,await profile(req.user.id));}));
router.patch('/avatar',wrap(async(req,res)=>{const id=req.body?.mediaId;if(typeof id!=='string'||Object.keys(req.body).length!==1)return bad(res,'mediaId required');const [r]=await db.execute("SELECT id FROM media WHERE id=? AND uploaded_by=? AND purpose='PROFILE' AND media_type='IMAGE'",[id,req.user.id]);if(!r.length)return bad(res,'Invalid profile media');await db.execute('UPDATE users SET avatar=? WHERE id=? AND active=1',[`/api/media/${id}`,req.user.id]);ok(res,await profile(req.user.id));}));
router.delete('/avatar',wrap(async(req,res)=>{await db.execute('UPDATE users SET avatar=NULL WHERE id=? AND active=1',[req.user.id]);ok(res,await profile(req.user.id));}));
module.exports=router;
