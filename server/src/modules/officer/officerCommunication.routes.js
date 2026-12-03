const router = require('express').Router();
const { handle } = require('./officerOperations.shared');
const { sendAdminMessage } = require('./officerCommunication.controller');
router.post('/complaints/:id/admin-message',handle(sendAdminMessage));
module.exports = router;
