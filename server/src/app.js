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
const complaintRoutes = require(
    "./routes/complaint.routes"
);

const mediaRoutes = require(
    "./routes/media.routes"
);

const citizenComplaintRoutes = require(
    "./modules/citizen/citizenComplaint.routes"
);

const citizenDashboardRoutes = require(
    "./modules/citizen/citizenDashboard.routes"
);

const citizenNotificationRoutes = require(
    "./modules/citizen/citizenNotification.routes"
);
const adminOperationsRoutes = require(
    "./modules/admin/adminOperations.routes"
);
const officerOperationsRoutes = require(
    "./modules/officer/officerOperations.routes"
);
const profileRoutes = require("./routes/profile.routes");

const passwordResetRoutes = require("./routes/passwordReset.routes");
const app = express();

app.use(cors({
    origin: process.env.CORS_ORIGIN ||
        "http://localhost:5173"
}));

app.use(express.json({ limit: "2mb" }));

app.use("/api/auth", authRoutes);

app.use("/api/officer/admins", officerAdminRoutes);
// Categories and departments
app.use("/api", complaintRoutes);

// Secure media upload and access
app.use("/api/media", mediaRoutes);

// Citizen complaint management
app.use(
    "/api/citizen/complaints",
    citizenComplaintRoutes
);

// Citizen dashboard
app.use(
    "/api/citizen/dashboard",
    citizenDashboardRoutes
);

// Citizen notifications
app.use(
    "/api/citizen/notifications",
    citizenNotificationRoutes
);
// Phase 3 - Admin Operations
app.use("/api/admin", adminOperationsRoutes);
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Welcome to CiviFix AI"
    });
});
// Phase 4 - Officer Operations
app.use("/api/officer", officerOperationsRoutes);
// Phase 5 - Profile and Account Management

app.use("/api/profile", profileRoutes);

app.use("/api/auth", passwordResetRoutes);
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