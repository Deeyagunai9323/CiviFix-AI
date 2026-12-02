const express = require("express");

const {
    authenticateToken
} = require("../../middleware/auth.middleware");

const {
    authorizeRoles
} = require("../../middleware/rbac.middleware");

const {
    createAdmin,
    getAdmins,
    updateAdminStatus
} = require("./officerAdmin.controller");

const router = express.Router();

router.use(
    authenticateToken,
    authorizeRoles("officer")
);

router.post("/", createAdmin);
router.get("/", getAdmins);
router.patch("/:id", updateAdminStatus);

module.exports = router;