const router = require("express").Router();
const { handle } = require("./adminOperations.shared");
const controller = require("./adminDashboard.controller");

router.get('/dashboard', handle(controller.getDashboard));
module.exports = router;
