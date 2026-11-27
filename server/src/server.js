const express = require("express");
const cors = require("cors");
require("dotenv").config();

const {
  testDatabaseConnection,
} = require("./config/database");

const authRoutes = require("./routes/auth.routes");
const citizenDashboardRoutes = require("./modules/citizen/citizenDashboard.routes");

const app = express();

const PORT = process.env.PORT || 5000;

// ============================================
// MIDDLEWARE
// ============================================

app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ============================================
// ROUTES
// ============================================

app.use("/api/auth", authRoutes);
app.use("/api/citizen", citizenDashboardRoutes);

// Complaint routes will be added later
// app.use("/api/complaints", complaintRoutes);

// ============================================
// STATIC UPLOADS
// ============================================

app.use("/uploads", express.static("uploads"));

// ============================================
// BASIC ROUTES
// ============================================

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Welcome to CiviFix AI API 🚀",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "CiviFix AI backend is running",
  });
});

// ============================================
// START SERVER
// ============================================

app.listen(PORT, async () => {
  console.log(
    `🚀 CiviFix AI server running on http://localhost:${PORT}`
  );

  await testDatabaseConnection();
});