import { Routes, Route } from "react-router-dom";

import App from "../App";

import CitizenLogin from "../pages/auth/CitizenLogin";
import CitizenRegister from "../pages/auth/CitizenRegister";

import CitizenDashboard from "../pages/citizen/CitizenDashboard";

export default function AppRoutes() {
  return (
    <Routes>

      {/* =========================
          PUBLIC HOME
      ========================= */}

      <Route
        path="/"
        element={<App />}
      />


      {/* =========================
          AUTHENTICATION
      ========================= */}

      <Route
        path="/login"
        element={<CitizenLogin />}
      />

      <Route
        path="/register"
        element={<CitizenRegister />}
      />


      {/* =========================
          CITIZEN
      ========================= */}

      <Route
        path="/citizen/dashboard"
        element={<CitizenDashboard />}
      />

    </Routes>
  );
}