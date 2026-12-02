const express = require("express");
const { rateLimit } = require("express-rate-limit");

const {
    register,
    login,
    me,
    logout,
    changePassword
} = require("../controllers/auth.controller");

const {
    authenticateToken
} = require("../middleware/auth.middleware");

const router = express.Router();

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: {
        success: false,
        message: "Too many attempts. Try again later."
    }
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);

router.get("/me", authenticateToken, me);

router.post(
    "/logout",
    authenticateToken,
    logout
);

router.patch(
    "/password",
    authenticateToken,
    authLimiter,
    changePassword
);

module.exports = router;