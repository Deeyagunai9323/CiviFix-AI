const router=require('express').Router();const c=require('./citizenComplaint.controller');const {authenticateToken}=require('../../middleware/auth.middleware');const {authorizeRoles}=require('../../middleware/rbac.middleware');
router.use(authenticateToken,authorizeRoles('citizen'));
router.post('/analyze',c.analyze);router.post('/duplicates',c.duplicates);router.post('/',c.submit);router.get('/',c.list);router.get('/:id/history',c.history);router.post('/:id/feedback',c.feedback);router.post('/:id/reopen',c.reopen);router.get('/:id',c.get);module.exports=router;
