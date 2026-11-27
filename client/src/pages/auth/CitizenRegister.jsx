import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  UserRound,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  ArrowLeft,
  CheckCircle2,
} from "lucide-react";

import "./Auth.css";
import { registerUser } from "../../services/authService";

function CitizenRegister() {
  const navigate = useNavigate();

  // ==========================================
  // FORM STATE
  // ==========================================

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Success modal
  const [showSuccess, setShowSuccess] = useState(false);


  // ==========================================
  // HANDLE INPUT
  // ==========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  };


  // ==========================================
  // VALIDATION
  // ==========================================

  const validateForm = () => {

    if (!form.name.trim()) {
      return "Please enter your full name.";
    }

    if (!form.email.trim()) {
      return "Please enter your email address.";
    }

    if (!form.phone.trim()) {
      return "Please enter your phone number.";
    }

    if (!/^\d{10}$/.test(form.phone.trim())) {
      return "Please enter a valid 10-digit phone number.";
    }

    if (!form.password) {
      return "Please create a password.";
    }

    if (form.password.length < 6) {
      return "Password must contain at least 6 characters.";
    }

    if (!form.confirmPassword) {
      return "Please confirm your password.";
    }

    if (form.password !== form.confirmPassword) {
      return "Passwords do not match.";
    }

    return "";
  };


  // ==========================================
  // REGISTER
  // ==========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    try {
      setLoading(true);

      /*
       * IMPORTANT:
       * These field names exactly match
       * your Node.js backend.
       */

      const payload = {
        fullName: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        address: null,
      };

      console.log("REGISTER PAYLOAD:", payload);

      const response = await registerUser(payload);

      console.log("Registration response:", response);

      // Show attractive success modal
      setShowSuccess(true);

    } catch (err) {
      console.error("Registration error:", err);

      setError(
        err.message ||
        "Registration failed. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };


  // ==========================================
  // RETURN
  // ==========================================

  return (
    <div className="auth-page">

      <div className="auth-container">

        {/* ======================================
            LEFT INFORMATION SECTION
        ====================================== */}

        <div className="auth-info">

          {/* LOGO */}

          <Link
            to="/"
            className="auth-logo"
          >

            <div className="auth-logo-icon">
              <ShieldCheck size={23} />
            </div>

            <span>
              CiviFix AI
            </span>

          </Link>


          {/* INTRO */}

          <div className="auth-info-content">

            <div className="auth-small-label">
              CITIZEN PLATFORM
            </div>

            <h1>
              Your Voice.
              <br />

              <span>
                Your City.
              </span>
            </h1>

            <p>
              Join CiviFix AI and help make
              Pune and Pimpri-Chinchwad
              cleaner, safer and smarter.
            </p>

          </div>


          {/* BENEFITS */}

          <div className="auth-benefits">

            <div className="auth-benefit">

              <div className="auth-benefit-icon">
                <CheckCircle2 size={17} />
              </div>

              <div>

                <strong>
                  Report Civic Issues
                </strong>

                <span>
                  Submit complaints with photos,
                  text or voice.
                </span>

              </div>

            </div>


            <div className="auth-benefit">

              <div className="auth-benefit-icon">
                <CheckCircle2 size={17} />
              </div>

              <div>

                <strong>
                  AI-Powered Prioritization
                </strong>

                <span>
                  Help authorities identify
                  urgent problems faster.
                </span>

              </div>

            </div>


            <div className="auth-benefit">

              <div className="auth-benefit-icon">
                <CheckCircle2 size={17} />
              </div>

              <div>

                <strong>
                  Track Your Complaints
                </strong>

                <span>
                  Follow the complete resolution
                  lifecycle.
                </span>

              </div>

            </div>


            <div className="auth-benefit">

              <div className="auth-benefit-icon">
                <CheckCircle2 size={17} />
              </div>

              <div>

                <strong>
                  Connect With Authorities
                </strong>

                <span>
                  Complaints are routed to the
                  appropriate department.
                </span>

              </div>

            </div>

          </div>


          {/* LOCATION */}

          <div className="auth-location">
            📍 Pune • Pimpri-Chinchwad
          </div>

        </div>


        {/* ======================================
            RIGHT FORM SECTION
        ====================================== */}

        <div className="auth-form-section">

          {/* HEADER */}

          <div className="auth-form-header">

            <div className="auth-form-icon">
              <UserRound size={22} />
            </div>

            <div>

              <div className="auth-form-label">
                CITIZEN ACCOUNT
              </div>

              <h2>
                Create Account
              </h2>

              <p>
                Join CiviFix AI and start
                improving your city.
              </p>

            </div>

          </div>


          {/* ERROR */}

          {error && (
            <div className="auth-error">

              <span>⚠</span>

              {error}

            </div>
          )}


          {/* FORM */}

          <form
            className="auth-form"
            onSubmit={handleSubmit}
          >

            {/* FULL NAME */}

            <div className="auth-field">

              <label htmlFor="name">
                Full Name
              </label>

              <div className="auth-input-wrapper">

                <UserRound
                  size={18}
                  className="auth-input-icon"
                />

                <input
                  id="name"
                  name="name"
                  type="text"
                  className="auth-input"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={handleChange}
                  autoComplete="name"
                />

              </div>

            </div>


            {/* EMAIL */}

            <div className="auth-field">

              <label htmlFor="email">
                Email Address
              </label>

              <div className="auth-input-wrapper">

                <Mail
                  size={18}
                  className="auth-input-icon"
                />

                <input
                  id="email"
                  name="email"
                  type="email"
                  className="auth-input"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                />

              </div>

            </div>


            {/* PHONE */}

            <div className="auth-field">

              <label htmlFor="phone">
                Mobile Number
              </label>

              <div className="auth-input-wrapper">

                <Phone
                  size={18}
                  className="auth-input-icon"
                />

                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  className="auth-input"
                  placeholder="10-digit mobile number"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength={10}
                  inputMode="numeric"
                  autoComplete="tel"
                />

              </div>

            </div>


            {/* PASSWORD */}

            <div className="auth-field">

              <label htmlFor="password">
                Password
              </label>

              <div className="auth-input-wrapper">

                <Lock
                  size={18}
                  className="auth-input-icon"
                />

                <input
                  id="password"
                  name="password"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  className="auth-input"
                  placeholder="Create a password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="auth-password-button"
                  onClick={() =>
                    setShowPassword(!showPassword)
                  }
                >

                  {showPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}

                </button>

              </div>

            </div>


            {/* CONFIRM PASSWORD */}

            <div className="auth-field">

              <label htmlFor="confirmPassword">
                Confirm Password
              </label>

              <div className="auth-input-wrapper">

                <Lock
                  size={18}
                  className="auth-input-icon"
                />

                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={
                    showConfirmPassword
                      ? "text"
                      : "password"
                  }
                  className="auth-input"
                  placeholder="Re-enter your password"
                  value={form.confirmPassword}
                  onChange={handleChange}
                  autoComplete="new-password"
                />

                <button
                  type="button"
                  className="auth-password-button"
                  onClick={() =>
                    setShowConfirmPassword(
                      !showConfirmPassword
                    )
                  }
                >

                  {showConfirmPassword ? (
                    <EyeOff size={18} />
                  ) : (
                    <Eye size={18} />
                  )}

                </button>

              </div>

            </div>


            {/* PASSWORD HINT */}

            <div className="auth-password-hint">

              <span>✓</span>

              Password must contain at least
              6 characters.

            </div>


            {/* SUBMIT */}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >

              {loading ? (
                <>
                  <span className="auth-spinner"></span>
                  Creating Account...
                </>
              ) : (
                "Create Citizen Account"
              )}

            </button>

          </form>


          {/* LOGIN */}

          <div className="auth-switch">

            Already have an account?{" "}

            <Link to="/login">
              Login here
            </Link>

          </div>


          {/* BACK */}

          <div className="auth-back">

            <Link to="/">

              <ArrowLeft size={15} />

              Back to CiviFix AI

            </Link>

          </div>

        </div>

      </div>


      {/* ========================================
          SUCCESS MODAL
      ======================================== */}

      {showSuccess && (

        <div className="success-overlay">

          <div className="success-modal">

            <div className="success-icon">

              <CheckCircle2 size={42} />

            </div>


            <div className="success-content">

              <h2>
                Account Created Successfully!
              </h2>

              <p>
                Welcome to CiviFix AI. Your citizen
                account has been created successfully.
              </p>

              <p className="success-subtext">
                You can now login and start reporting
                civic issues in Pune and
                Pimpri-Chinchwad.
              </p>

            </div>


            <button
              className="success-button"
              onClick={() => navigate("/login")}
            >
              Continue to Login
            </button>

          </div>

        </div>

      )}

    </div>
  );
}

export default CitizenRegister;