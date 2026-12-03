const router = require('express').Router();
const {authenticateToken} = require('../../middleware/auth.middleware');
const {authorizeRoles} = require('../../middleware/rbac.middleware');
router.use(authenticateToken, authorizeRoles('admin'));

router.use(require("./adminComplaint.routes"));
router.use(require("./adminDashboard.routes"));
router.use(require("./adminWorker.routes"));
router.use(require("./adminAssignment.routes"));
router.use(require("./adminEvidence.routes"));
router.use(require("./adminNotification.routes"));

router.use(require("./adminCitizen.routes"));

router.use(require("./adminOfficer.routes"));
module.exports = router;
