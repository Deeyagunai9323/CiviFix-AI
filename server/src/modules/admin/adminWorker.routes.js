const router = require("express").Router();
const { handle } = require("./adminOperations.shared");
const controller = require("./adminWorker.controller");

router.get('/workers', handle(controller.listWorkers));
router.get('/workers/:id', handle(controller.getWorker));
router.post('/workers', handle(controller.createWorker));
router.patch('/workers/:id', handle(controller.editWorker));
router.patch('/workers/:id/status', handle(controller.editWorker));
module.exports = router;
