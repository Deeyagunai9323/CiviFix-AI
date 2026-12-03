const router = require("express").Router();
const { authenticateToken } = require("../../middleware/auth.middleware");
const { authorizeRoles } = require("../../middleware/rbac.middleware");

router.use(authenticateToken, authorizeRoles("officer"));
router.use(require("./officerDashboard.routes"));
router.use(require("./officerComplaint.routes"));
router.use(require("./officerScope.routes"));
router.use(require("./officerReview.routes"));
router.use(require("./officerNotification.routes"));
router.use(require("./officerCommunication.routes"));
module.exports = router;
