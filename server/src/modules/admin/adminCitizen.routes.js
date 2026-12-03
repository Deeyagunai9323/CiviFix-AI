const router = require('express').Router();
const { handle } = require('./adminOperations.shared');
const { getComplaintCitizen } = require('./adminCitizen.controller');
router.get('/complaints/:id/citizen', handle(getComplaintCitizen));
module.exports = router;
