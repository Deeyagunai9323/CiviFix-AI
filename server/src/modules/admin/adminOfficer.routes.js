const router = require('express').Router();
const { handle } = require('./adminOperations.shared');
const { sendOfficerMessage } = require('./adminOfficer.controller');
router.post('/complaints/:id/officer-message',handle(sendOfficerMessage));
module.exports = router;
