const router = require("express").Router();
const { handle } = require("./officerOperations.shared");
const controller = require("./officerScope.controller");

router.get('/wards', handle(controller.listWards));
router.get('/scopes', handle(controller.listScopes));
router.post('/scopes', handle(controller.createScope));
router.patch('/scopes/:id', handle(controller.updateScope));
module.exports = router;
