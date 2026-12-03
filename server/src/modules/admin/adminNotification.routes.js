const router = require("express").Router();
const { handle } = require("./adminOperations.shared");
const controller = require("./adminNotification.controller");

router.get('/notifications', handle(controller.listNotifications));
router.patch('/notifications/:id/read', handle(controller.markRead));
module.exports = router;
