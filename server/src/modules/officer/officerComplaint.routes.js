const router = require("express").Router();
const { handle } = require("./officerOperations.shared");
const controller = require("./officerComplaint.controller");

router.get('/complaints', handle(controller.listComplaints));
router.get('/complaints/:id', handle(controller.getComplaint));
router.get('/complaints/:id/history', handle(controller.getHistory));
router.get('/complaints/:id/evidence', handle(controller.getEvidence));
router.patch('/complaints/:id/route', handle(controller.routeComplaint));
router.patch('/complaints/:id/priority', handle(require("./officerPriority.controller").overridePriority));
module.exports = router;
