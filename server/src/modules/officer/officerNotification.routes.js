const router = require("express").Router();
const { handle } = require("./officerOperations.shared");
const controller = require("./officerNotification.controller");

router.get('/notifications', handle(controller.listNotifications));
router.patch('/notifications/:id/read', handle(controller.readNotification));
module.exports = router;
