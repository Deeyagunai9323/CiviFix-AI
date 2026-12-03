const router=require('express').Router();const db=require('../config/db');const {randomUUID,createHash}=require('crypto');const fs=require('fs/promises');const path=require('path');const {rateLimit}=require('express-rate-limit');const upload=require('../middleware/upload.middleware');const {authenticateToken}=require('../middleware/auth.middleware');const {authorizeRoles}=require('../middleware/rbac.middleware');const root=path.resolve(__dirname,'../../private-media');
const { rateLimitMessage, AppError } = require('../middleware/error.middleware');
router.use(authenticateToken,authorizeRoles('citizen','admin','officer'));
router.post('/',rateLimit({windowMs:60000,limit:10,message:rateLimitMessage}),upload,async(req,res,next)=>{let dest;try{const f=req.file;const purpose=req.body?.purpose;if(!f||!(req.user.role==='citizen'?['COMPLAINT','VOICE','PROFILE']:req.user.role==='admin'?['PROGRESS','COMPLETION','PROFILE']:['PROFILE']).includes(purpose))return res.status(400).json({success:false,message:'File and purpose required'});const b=f.buffer;let mime,ext; if(b.length>=12&&b.subarray(0,3).equals(Buffer.from([255,216,255]))){mime='image/jpeg';ext='jpg';}else if(b.length>=12&&b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))){mime='image/png';ext='png';}else if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WEBP'){mime='image/webp';ext='webp';}else if(b.length>=12&&b.toString('ascii',0,4)==='RIFF'&&b.toString('ascii',8,12)==='WAVE'){mime='audio/wav';ext='wav';}else if(b.length>=4&&b.subarray(0,4).equals(Buffer.from([26,69,223,163]))&&f.mimetype==='audio/webm'){mime='audio/webm';ext='webm';}else if(b.length>=4&&b.toString('ascii',0,4)==='OggS'&&f.mimetype==='audio/ogg'){mime='audio/ogg';ext='ogg';}if(!mime||!mime.startsWith(purpose==='VOICE'?'audio/':'image/'))return res.status(415).json({success:false,message:'Unsupported file format'});const id=randomUUID(),key=`${id}.${ext}`;await fs.mkdir(root,{recursive:true});dest=path.join(root,key);await fs.writeFile(dest,b,{flag:'wx'});await db.execute('INSERT INTO media (id,uploaded_by,media_type,purpose,storage_key,mime_type,file_size,file_hash) VALUES (?,?,?,?,?,?,?,?)',[id,req.user.id,purpose==='VOICE'?'AUDIO':'IMAGE',purpose,key,mime,b.length,createHash('sha256').update(b).digest('hex')]);res.status(201).json({success:true,data:{mediaId:id,url:`/api/media/${id}`,mimeType:mime}});}catch(e){if(dest)await fs.unlink(dest).catch(()=>{});next(e);}});
router.get('/:id', async (req, res, next) => {
    try {
        const u = req.user.id;
        const role = req.user.role;

        const [r] = await db.execute(
            `SELECT m.storage_key, m.mime_type
             FROM media m
             WHERE m.id = ?
             AND (
                m.uploaded_by = ?

                OR (
                    ? IN ('admin', 'officer')

                    AND EXISTS (
                        SELECT 1
                        FROM users au
                        JOIN roles ar ON ar.id = au.role_id
                        WHERE au.id = ?
                        AND au.active = 1
                        AND ar.role_name = ?
                    )

                    AND EXISTS (
                        SELECT 1
                        FROM complaints c
                        WHERE c.photo_id = m.id
                        OR c.audio_id = m.id
                        OR EXISTS (
                            SELECT 1
                            FROM complaint_evidence e
                            WHERE e.complaint_id = c.id
                            AND e.media_id = m.id
                        )
                    )
                )

                OR (
                    ? = 'citizen'
                    AND EXISTS (
                        SELECT 1
                        FROM complaints c
                        JOIN complaint_evidence e
                            ON e.complaint_id =
                               COALESCE(c.master_id, c.id)
                        JOIN complaints master
                            ON master.id = e.complaint_id
                        WHERE c.citizen_id = ?
                        AND e.media_id = m.id
                        AND master.status IN ('Resolved', 'Closed')
                    )
                )
             )`,
            [
                req.params.id,
                u,
                role,
                u,
                role,
                role,
                u
            ]
        );

        if (!r.length) {
            return res.status(404).json({
                success: false,
                message: 'Media not found'
            });
        }

        const m = r[0];

        // Prevent unauthorized file-path access
        if (
            !/^[a-f0-9-]{36}\.(jpg|png|webp|wav|webm|ogg)$/
                .test(m.storage_key)
        ) {
            return next(
                new AppError(404, 'Media not found')
            );
        }

        res.set({
            'Content-Type': m.mime_type,
            'X-Content-Type-Options': 'nosniff',
            'Cache-Control': 'private, no-store'
        });

        res.sendFile(m.storage_key, { root }, e => {
            if (e) {
                next(
                    res.headersSent
                        ? e
                        : new AppError(404, 'Media not found')
                );
            }
        });

    } catch (e) {
        next(e);
    }
});

module.exports = router;