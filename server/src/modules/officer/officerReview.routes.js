const router = require("express").Router();
const { handle } = require("./officerOperations.shared");
const controller = require("./officerReview.controller");

router.get('/reviews', handle(controller.listReviews));
router.get('/reviews/:id', handle(controller.getReview));
router.patch('/reviews/:id/decision', handle(controller.decideReview));
module.exports = router;
