const express = require("express");

const {
  getCitizenDashboard,
} = require("./citizenDashboard.controller");

const {
  authenticateToken,
} = require("../../middleware/auth.middleware");

const router = express.Router();

/*
|--------------------------------------------------------------------------
| CITIZEN DASHBOARD
|--------------------------------------------------------------------------
| GET /api/citizen/dashboard
|--------------------------------------------------------------------------
*/

router.get(
  "/dashboard",
  authenticateToken,
  getCitizenDashboard
);

module.exports = router;