import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import {
  Phone,
  Lock,
  Eye,
  EyeOff,
  UserRound,
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";

import "./Auth.css";

import { loginUser } from "../../services/authService";


function CitizenLogin() {
  const navigate = useNavigate();


  // ==========================================
  // STATE
  // ==========================================

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [showSuccess, setShowSuccess] = useState(false);


  // ==========================================
  // LOGIN
  // ==========================================

  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");


    // Validation

    if (!phone || !password) {

      setError(
        "Please enter phone number and password."
      );

      return;
    }


    if (!/^\d{10}$/.test(phone.trim())) {

      setError(
        "Please enter a valid 10-digit phone number."
      );

      return;
    }


    try {

      setLoading(true);


      // ========================================
      // LOGIN API
      // ========================================

      const response = await loginUser({
        phone: phone.trim(),
        password,
      });


      console.log(
        "Login response:",
        response
      );


      // ========================================
      // SAVE TOKEN
      // ========================================

      if (response.token) {

        localStorage.setItem(
          "token",
          response.token
        );

      }


      // ========================================
      // SAVE USER
      // ========================================

      if (response.user) {

        localStorage.setItem(
          "user",
          JSON.stringify(response.user)
        );

      }


      localStorage.setItem(
        "isLoggedIn",
        "true"
      );


      // Show success modal

      setShowSuccess(true);


      // Redirect after animation

      setTimeout(() => {

        navigate(
          "/citizen/dashboard"
        );

      }, 1800);


    } catch (err) {

      console.error(
        "Login error:",
        err
      );


      setError(
        err.message ||
        "Login failed. Please check your credentials."
      );


    } finally {

      setLoading(false);

    }

  };


  return (
    <div className="auth-page">

      <div className="auth-container">


        {/* =====================================
            LEFT PANEL
        ===================================== */}

        <div className="auth-info">


          {/* LOGO */}

          <Link
            to="/"
            className="auth-logo"
          >

            <div className="auth-logo-icon">

              <ShieldCheck size={24} />

            </div>

            <span>
              CiviFix AI
            </span>

          </Link>


          {/* CONTENT */}

          <div className="auth-info-content">

            <div className="auth-small-label">
              CITIZEN PLATFORM
            </div>


            <h1>

              Make Pune
              <br />

              <span>
                Better Together.
              </span>

            </h1>


            <p>

              Report civic issues, track
              complaints, and help make
              Pune and Pimpri-Chinchwad
              cleaner, safer and smarter.

            </p>

          </div>


          {/* BENEFITS */}

          <div className="auth-benefits">


            <div className="auth-benefit">

              <div className="auth-benefit-icon">
                ✓
              </div>

              <div>

                <strong>
                  AI-powered civic issue detection
                </strong>

                <span>
                  Smart identification of civic problems.
                </span>

              </div>

            </div>


            <div className="auth-benefit">

              <div className="auth-benefit-icon">
                ✓
              </div>

              <div>

                <strong>
                  Real-time complaint tracking
                </strong>

                <span>
                  Follow your complaint from submission
                  to resolution.
                </span>

              </div>

            </div>


            <div className="auth-benefit">

              <div className="auth-benefit-icon">
                ✓
              </div>

              <div>

                <strong>
                  Voice grievance support
                </strong>

                <span>
                  Report civic issues using voice.
                </span>

              </div>

            </div>


            <div className="auth-benefit">

              <div className="auth-benefit-icon">
                ✓
              </div>

              <div>

                <strong>
                  Direct department routing
                </strong>

                <span>
                  Complaints reach the appropriate
                  authority.
                </span>

              </div>

            </div>


          </div>


          {/* LOCATION */}

          <div className="auth-location">

            📍 Pune • Pimpri-Chinchwad

          </div>


        </div>


        {/* =====================================
            RIGHT LOGIN FORM
        ===================================== */}

        <div className="auth-form-section">


          {/* HEADER */}

          <div className="auth-form-header">

            <div className="auth-form-icon">

              <UserRound size={22} />

            </div>


            <div>

              <div className="auth-form-label">

                CITIZEN PORTAL

              </div>


              <h2>
                Welcome Back
              </h2>


              <p>
                Login to your CiviFix AI account.
              </p>

            </div>

          </div>


          {/* ERROR */}

          {error && (

            <div className="auth-error">

              <span>
                ⚠
              </span>

              {error}

            </div>

          )}


          {/* FORM */}

          <form
            className="auth-form"
            onSubmit={handleSubmit}
          >


            {/* PHONE */}

            <div className="auth-field">

              <label htmlFor="phone">

                Mobile Number

              </label>


              <div className="auth-input-wrapper">

                <Phone
                  size={19}
                  className="auth-input-icon"
                />


                <input
                  id="phone"
                  name="phone"
                  className="auth-input"
                  type="tel"
                  placeholder="Enter your mobile number"
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value)
                  }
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
                  size={19}
                  className="auth-input-icon"
                />


                <input
                  id="password"
                  name="password"
                  className="auth-input"
                  type={
                    showPassword
                      ? "text"
                      : "password"
                  }
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) =>
                    setPassword(e.target.value)
                  }
                  autoComplete="current-password"
                />


                <button
                  type="button"
                  className="auth-password-button"
                  onClick={() =>
                    setShowPassword(
                      !showPassword
                    )
                  }
                  aria-label={
                    showPassword
                      ? "Hide password"
                      : "Show password"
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


            {/* LOGIN BUTTON */}

            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >

              {loading ? (

                <>
                  <span className="auth-spinner"></span>
                  Logging in...
                </>

              ) : (

                "Login to CiviFix"

              )}

            </button>


          </form>


          {/* REGISTER */}

          <div className="auth-switch">

            Don't have an account?{" "}

            <Link to="/register">
              Create Account
            </Link>

          </div>


          {/* BACK */}

          <div className="auth-back">

            <Link to="/">

              <ArrowLeft size={14} />

              Back to CiviFix AI

            </Link>

          </div>


        </div>

      </div>


      {/* ========================================
          LOGIN SUCCESS MODAL
      ======================================== */}

      {showSuccess && (

        <div className="success-overlay">

          <div className="success-modal">

            <div className="success-icon">

              <CheckCircle2 size={42} />

            </div>


            <div className="success-content">

              <h2>
                Welcome Back! 🎉
              </h2>

              <p>
                You have successfully logged in
                to your CiviFix AI account.
              </p>

              <p className="success-subtext">
                Taking you to your citizen dashboard...
              </p>

            </div>


            <div className="success-loading">

              <span></span>
              <span></span>
              <span></span>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}


export default CitizenLogin;