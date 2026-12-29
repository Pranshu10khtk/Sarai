import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function Signup() {
  const { signup } = useAuth();
  const { showSuccess, showError } = useFlash();
  const navigate = useNavigate();
  const usernameRef = useRef(null);

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [terms, setTerms] = useState(false);
  const [emailSelected, setEmailSelected] = useState(false);
  const [validated, setValidated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidated(true);
    if (username.trim().length < 3 || !email.trim() || password.length < 8 || !terms) {
      return;
    }

    setSubmitting(true);
    try {
      const data = await signup({ username: username.trim(), email: email.trim(), password });
      showSuccess(data.message || "Welcome to Sarai. Your stay starts here.");
      navigate("/listings", { replace: true });
    } catch (err) {
      showError(err.message || "Could not create account.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout title="Sarai — Create Account">
      <main className="signup-page">
        <section className="signup-panel" aria-labelledby="signup-heading">
          <div className="signup-form-wrap">
            <p className="signup-eyebrow">Welcome to Sarai</p>
            <h1 id="signup-heading">Create your account</h1>

            <div className="signup-options" aria-label="Choose a sign up method">
              <button
                type="button"
                className="signup-social signup-facebook"
                onClick={() => showError("Facebook sign in needs OAuth credentials before it can be enabled.")}
              >
                <i className="fa-brands fa-facebook-f" aria-hidden="true" />
                <span>Continue with Facebook</span>
              </button>
              <button
                type="button"
                className={`signup-social signup-email-choice ${emailSelected ? "is-selected" : ""}`}
                aria-expanded={emailSelected}
                aria-controls="email-signup-form"
                onClick={() => {
                  setEmailSelected(true);
                  usernameRef.current?.focus();
                }}
              >
                <i className="fa-regular fa-envelope" aria-hidden="true" />
                <span>Continue with email</span>
              </button>
            </div>

            <div className="signup-divider"><span>or</span></div>

            <form
              className={`signup-form needs-validation is-visible ${validated ? "was-validated" : ""}`}
              id="email-signup-form"
              onSubmit={handleSubmit}
              noValidate
            >
              <div className="signup-field">
                <label htmlFor="username">Your name</label>
                <input
                  ref={usernameRef}
                  id="username"
                  name="username"
                  type="text"
                  placeholder="e.g. Alex Morgan"
                  autoComplete="username"
                  required
                  minLength={3}
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
                <div className="invalid-feedback">Please enter at least 3 characters.</div>
              </div>

              <div className="signup-field">
                <label htmlFor="email">Email address</label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
                <div className="invalid-feedback">Please enter a valid email address.</div>
              </div>

              <div className="signup-field">
                <label htmlFor="password">Create a password</label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  placeholder="At least 8 characters"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <div className="invalid-feedback">Your password needs at least 8 characters.</div>
              </div>

              <label className="signup-consent">
                <input
                  name="terms"
                  type="checkbox"
                  required
                  checked={terms}
                  onChange={(e) => setTerms(e.target.checked)}
                />
                <span>I agree to the Sarai terms and privacy policy.</span>
              </label>

              <button type="submit" className="signup-submit" disabled={submitting}>
                {submitting ? "Creating account..." : "Create my account"}{" "}
                <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </button>
            </form>

            <p className="signup-login-prompt">
              Already a member? <Link to="/user/login">Log in</Link>
            </p>
          </div>
        </section>
      </main>
    </MainLayout>
  );
}
