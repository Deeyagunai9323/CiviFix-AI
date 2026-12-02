const express = require("express");
const cors = require("cors");

require("dotenv").config();

const db = require("./config/db");

const authRoutes = require("./routes/auth.routes");

const officerAdminRoutes = require(
    "./modules/officer/officerAdmin.routes"
);

const {
    authenticateToken
} = require("./middleware/auth.middleware");

const {
    authorizeRoles
} = require("./middleware/rbac.middleware");

const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN ||
        "http://localhost:5173"
}));

app.use(express.json({ limit: "2mb" }));

app.use("/api/auth", authRoutes);

app.use("/api/officer/admins", officerAdminRoutes);

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to CiviFix AI"
    });
});

app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            success: true,
            message: "Backend running",
            database: "connected"
        });

    } catch {
        res.status(503).json({
            success: false,
            database: "disconnected"
        });
    }
});

// Temporary RBAC testing endpoints
["citizen", "admin", "officer"].forEach(role => {
    app.get(
        `/api/${role}/access`,
        authenticateToken,
        authorizeRoles(role),
        (req, res) => {
            res.json({
                success: true,
                message: `${role} access granted`
            });
        }
    );
});

app.use((error, req, res, next) => {
    console.error(error.code || "Server error");

    res.status(500).json({
        success: false,
        message: "Internal server error"
    });
});

module.exports = app;