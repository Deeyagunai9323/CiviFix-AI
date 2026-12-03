const router = require("express").Router();
const { handle } = require("./adminOperations.shared");
const controller = require("./adminComplaint.controller");

router.get('/scopes', handle(controller.listScopes));
router.get('/complaints', handle(controller.listComplaints));
router.get('/map', handle(controller.getMap));
router.get('/complaints/:id', handle(controller.getComplaint));
router.get('/complaints/:id/history', handle(controller.getHistory));
module.exports = router;
