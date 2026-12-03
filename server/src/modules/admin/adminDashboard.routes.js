const router = require("express").Router();

const {
    handle
} = require("./adminOperations.shared");

const controller = require("./adminDashboard.controller");

// Existing dashboard API
router.get(
    '/dashboard',
    handle(controller.getDashboard)
);

// New department statistics API
router.get(
    '/dashboard/departments',
    handle(controller.getDepartmentStats)
);

module.exports = router;