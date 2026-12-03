const router = require("express").Router();
const { handle } = require("./adminOperations.shared");
const controller = require("./adminEvidence.controller");

router.post('/complaints/:id/evidence', handle(controller.addEvidence));
router.get('/complaints/:id/evidence', handle(controller.listEvidence));
router.post('/complaints/:id/request-review', handle(controller.requestReview));
module.exports = router;
