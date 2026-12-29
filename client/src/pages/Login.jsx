import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function Login() {
  const { login } = useAuth();
  const { showSuccess, showError } = useFlash();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [validated, setValidated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidated(true);
    if (!identifier.trim() || !password) return;

    setSubmitting(true);
    try {
      const data = await login({ username: identifier.trim(), password, remember });
      showSuccess(data.message || "Welcome back to Sarai.");
      const safeTarget = typeof from === "string" && from.startsWith("/") && !from.startsWith("//")
        ? from
        : (data.redirectTo || "/listings");
      navigate(safeTarget, { replace: true });
    } catch (err) {
      showError(err.message || "Enter your username or email and password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout title="Sarai — Log in">
      <main className="login-page">
        <section className="login-visual" aria-label="A peaceful hotel room">
          <div className="login-visual-content">
            <p className="login-kicker"><i className="fa-solid fa-key" /> Your next stay awaits</p>
            <h1>Come back to somewhere beautiful.</h1>
            <p>Your saved stays and favourite escapes are waiting for you.</p>
            <div className="login-travel-note">
              <i className="fa-solid fa-moon" />
              <span>Good to see you again</span>
            </div>
          </div>
        </section>

        <section className="login-panel">
          <div className="login-form-wrap">
            <p className="login-eyebrow">Welcome back</p>
            <h2>Return to Sarai</h2>
            <p className="login-intro">Sign in to manage your stays and find your next place to pause.</p>

            <form
              className={`login-form needs-validation ${validated ? "was-validated" : ""}`}
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="login-field">
                <label htmlFor="login-username">Username or email</label>
                <input
                  id="login-username"
                  name="username"
                  type="text"
                  placeholder="Enter your username or email"
                  autoComplete="username"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                />
                <div className="invalid-feedback">Please enter your username or email.</div>
              </div>

              <div className="login-field">
                <div className="login-label-row">
                  <label htmlFor="login-password">Password</label>
                  <span className="login-help-link">Password protected</span>
                </div>
                <div className="login-password-wrap">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="login-password-toggle"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    title={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    <i className={`fa-regular fa-eye${showPassword ? "-slash" : ""}`} aria-hidden="true" />
                  </button>
                </div>
                <div className="invalid-feedback">Please enter your password.</div>
              </div>

              <label className="login-remember">
                <input
                  type="checkbox"
                  name="remember"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                />
                <span>Keep me signed in on this device</span>
              </label>

              <button type="submit" className="login-submit" disabled={submitting}>
                {submitting ? "Signing in..." : "Sign in"}{" "}
                <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </button>
            </form>

            <div className="login-divider"><span>New to Sarai?</span></div>
            <Link to="/user/signup" className="login-signup-link">
              Create an account <i className="fa-solid fa-arrow-up-right-from-square" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </main>
    </MainLayout>
  );
}
