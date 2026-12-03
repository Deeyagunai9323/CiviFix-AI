const router = require("express").Router();
const { handle } = require("./adminOperations.shared");
const controller = require("./adminAssignment.controller");

router.post('/complaints/:id/assign', handle(controller.assignWorker));
router.get('/assignments', handle(controller.listAssignments));
router.get('/assignments/:id', handle(controller.getAssignment));
for (const action of ['start','cancel','progress']) {
    router.patch('/assignments/:id/' + action, handle(controller.changeAssignment(action)));
}
module.exports = router;
