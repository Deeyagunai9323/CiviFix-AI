const router = require("express").Router();
const { handle } = require("./officerOperations.shared");
const controller = require("./officerDashboard.controller");
const { listPending } = require("./officerPending.controller");

router.get('/dashboard', handle(controller.dashboard));
router.get("/pending", handle(listPending));
router.get('/analytics', handle(controller.analytics));
router.get('/audit-logs', handle(controller.auditLogs));
router.get("/map", handle(require("./officerMap.controller").listMap));
module.exports = router;
