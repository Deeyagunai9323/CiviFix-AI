const router = require("express").Router();
const { handle } = require("./officerOperations.shared");
const controller = require("./officerDashboard.controller");

router.get('/dashboard', handle(controller.dashboard));
router.get('/analytics', handle(controller.analytics));
router.get('/audit-logs', handle(controller.auditLogs));
module.exports = router;
