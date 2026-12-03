
import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  KeyRound,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2
} from "lucide-react";

import PublicLayout from "../../components/common/PublicLayout";
import AuthIntro from "./AuthIntro";
import { api } from "../../services/api.js";

export default function ForgotPassword() {
  const location = useLocation();

  const isReset = location.pathname === "/reset-password";

  const token = new URLSearchParams(
    location.search
  ).get("token");

  const validToken = /^[a-f0-9]{64}$/.test(token || "");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();

    if (loading) return;

    setError("");
    setSuccess("");

    if (isReset) {
      if (!validToken) {
        setError("Invalid or expired reset link.");
        return;
      }

      const strongPassword =
        password.length >= 8 &&
        new TextEncoder().encode(password).length <= 72 &&
        /[A-Z]/.test(password) &&
        /[a-z]/.test(password) &&
        /[0-9]/.test(password) &&
        /[\W_]/.test(password);

      if (!strongPassword) {
        setError(
          "Use at least 8 characters with uppercase, lowercase, a number and a special character."
        );
        return;
      }

      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      if (isReset) {
        // Reset password API
        await api.post("/auth/reset-password", {
          token: token,
          newPassword: password
        });

        setPassword("");
        setConfirmPassword("");

        setSuccess(
          "Password reset successfully. You can now sign in with your new password."
        );
      } else {
        // Forgot password API
        await api.post("/auth/forgot-password", {
          email: email.trim().toLowerCase()
        });

        setSuccess(
          "If your account is eligible, a password reset link will be sent to your registered email address."
        );
      }
    } catch (err) {
      setError(
        err.message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <PublicLayout>
      <div className="cf-auth-wrap civic-auth-card civic-auth-recovery">

        <AuthIntro mode="recovery" />

        <section
          className="cf-auth-panel"
          aria-labelledby="recovery-heading"
        >

          <div className="civic-recovery-icon">
            {success ? (
              <CheckCircle2 size={28} />
            ) : (
              <KeyRound size={28} />
            )}
          </div>

          <div className="civic-auth-heading">

            <span className="cf-eyebrow">
              ACCOUNT RECOVERY
            </span>

            <h2 id="recovery-heading">
              {success
                ? isReset
                  ? "Password updated"
                  : "Check your email"
                : isReset
                  ? "Create a new password"
                  : "Forgot your password?"}
            </h2>

            <p className="cf-muted">
              {isReset
                ? "Secure your account with a new password."
                : "Recover access to your CiviFix AI account."}
            </p>

          </div>

          {success ? (
            <>
              <p className="cf-success" role="status">
                {success}
              </p>

              {!isReset && (
                <p className="cf-muted">
                  Please check your inbox and spam folder.
                  The reset link is valid for 15 minutes.
                </p>
              )}

              <Link
                to="/login"
                className="cf-button cf-full civic-auth-submit"
              >
                Back to sign in
                <ArrowRight size={18} />
              </Link>
            </>
          ) : isReset && !validToken ? (
            <>
              <p className="cf-error" role="alert">
                This password reset link is missing or invalid.
              </p>

              <Link
                to="/forgot-password"
                className="cf-button cf-full civic-auth-submit"
              >
                Request a new reset link
                <ArrowRight size={18} />
              </Link>
            </>
          ) : (
            <form
              className="cf-form civic-auth-form"
              onSubmit={handleSubmit}
              aria-busy={loading}
            >

              {!isReset ? (
                <>
                  <p className="cf-muted">
                    Enter your registered email address
                    to receive a secure password reset link.
                  </p>

                  <label htmlFor="recovery-email">
                    Email address
                  </label>

                  <div className="civic-auth-input">
                    <Mail size={18} aria-hidden="true" />

                    <input
                      id="recovery-email"
                      type="email"
                      placeholder="Enter your registered email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      autoComplete="email"
                      maxLength={254}
                      required
                    />
                  </div>
                </>
              ) : (
                <>
                  <label htmlFor="new-password">
                    New password
                  </label>

                  <div className="civic-auth-input civic-auth-password">

                    <LockKeyhole size={18} aria-hidden="true" />

                    <input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      required
                    />

                    <button
                      type="button"
                      className="cf-icon-button"
                      aria-label={
                        showPassword
                          ? "Hide passwords"
                          : "Show passwords"
                      }
                      aria-pressed={showPassword}
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword
                        ? <EyeOff size={19} />
                        : <Eye size={19} />}
                    </button>

                  </div>

                  <label htmlFor="confirm-password">
                    Confirm password
                  </label>

                  <div className="civic-auth-input">

                    <LockKeyhole size={18} aria-hidden="true" />

                    <input
                      id="confirm-password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      autoComplete="new-password"
                      required
                    />

                  </div>
                </>
              )}

              <div className="civic-auth-disclosure">

                <ShieldCheck size={20} aria-hidden="true" />

                <p>
                  {isReset
                    ? "Use at least 8 characters with uppercase, lowercase, numbers and special characters."
                    : "For your security, the password reset link expires after 15 minutes."}
                </p>

              </div>

              {error && (
                <p className="cf-error" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                className="cf-button cf-full civic-auth-submit"
                disabled={loading}
              >
                {loading
                  ? "Please wait..."
                  : isReset
                    ? "Reset password"
                    : "Send reset link"}

                <ArrowRight size={18} />
              </button>

              <p className="civic-auth-switch">
                Remember your password?{" "}
                <Link to="/login">Sign in</Link>
              </p>

            </form>
          )}

          <p className="civic-auth-switch">
            Need more help?{" "}
            <Link to="/contact">Contact & help</Link>
          </p>

        </section>
      </div>
    </PublicLayout>
  );
}
