"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading: authLoading, login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Already signed in: go straight to the dashboard
  useEffect(() => {
    if (!authLoading && user) router.replace("/dashboard");
  }, [authLoading, user, router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "login") await login(email, password);
      else await register({ email, password, firstName, lastName });
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur de connexion.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <main className="login-page">
        <section className="login-brand">
          <div className="brand-logo">C</div>
          <h1>CloudOps</h1>
          <p className="brand-subtitle">CLOUD INFRASTRUCTURE PLATFORM</p>

          <div className="brand-content">
            <div className="brand-tag">● CLOUD MANAGEMENT PLATFORM</div>
            <h2>
              Control your infrastructure.
              <span> Simplify your operations.</span>
            </h2>
            <p>
              Monitor your servers, manage your resources and secure
              your cloud infrastructure from one powerful platform.
            </p>

            <div className="brand-features">
              <div className="feature">
                <span>◈</span>
                <div>
                  <strong>Smart Monitoring</strong>
                  <small>Track infrastructure performance</small>
                </div>
              </div>
              <div className="feature">
                <span>⬡</span>
                <div>
                  <strong>Secure Management</strong>
                  <small>Manage access and platform security</small>
                </div>
              </div>
            </div>
          </div>

          <small className="brand-footer">
            © 2026 CloudOps Platform. All rights reserved.
          </small>
        </section>

        <section className="login-form-side">
          <div className="login-card">
            <div className="mobile-brand">
              <div className="brand-logo">C</div>
              <h1>CloudOps</h1>
            </div>

            <div className="welcome-label">
              {mode === "login" ? "WELCOME BACK" : "GET STARTED"}
            </div>
            <h2>{mode === "login" ? "Sign in to your account" : "Create your account"}</h2>
            <p className="form-description">
              {mode === "login"
                ? "Welcome back! Please enter your details."
                : "New accounts get the Viewer role. An administrator can upgrade it."}
            </p>

            <form onSubmit={handleSubmit}>
              {mode === "register" && (
                <>
                  <label htmlFor="firstName">First name</label>
                  <input
                    id="firstName"
                    required
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                  />
                  <label htmlFor="lastName">Last name</label>
                  <input
                    id="lastName"
                    required
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                  />
                </>
              )}

              <label htmlFor="email">Email address</label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />

              <div className="password-label">
                <label htmlFor="password">Password</label>
              </div>

              <div className="password-field">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="show-password"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>

              {error && <div className="login-error" role="alert">{error}</div>}

              <button className="login-submit" type="submit" disabled={loading}>
                {loading
                  ? "Please wait..."
                  : mode === "login"
                    ? "Sign in"
                    : "Create account"}
                {!loading && <span> →</span>}
              </button>
            </form>

            <div className="login-switch-row">
              {mode === "login" ? "No account yet? " : "Already registered? "}
              <button
                type="button"
                className="login-switch"
                onClick={() => {
                  setMode(mode === "login" ? "register" : "login");
                  setError("");
                }}
              >
                {mode === "login" ? "Create one" : "Sign in"}
              </button>
            </div>

            <div className="secure-note">
              <span>🔒</span>
              Secure access · CloudOps Infrastructure Platform
            </div>
          </div>
        </section>
      </main>

      <style jsx global>{`
        * {
          box-sizing: border-box;
        }

        body {
          margin: 0;
          font-family: var(--font-geist-sans), Arial, Helvetica, sans-serif;
        }

        .login-page {
          min-height: 100vh;
          min-height: 100svh;
          display: grid;
          grid-template-columns: 1fr 1fr;
          background: #f4f7fc;
          color: #17233d;
        }

        .login-brand {
          background: linear-gradient(145deg, #07152f, #102e62 65%, #1762a6);
          color: white;
          padding: 55px 9%;
          display: flex;
          flex-direction: column;
          position: relative;
          overflow: hidden;
          isolation: isolate;
        }

        .login-brand::before,
        .login-brand::after {
          content: "";
          position: absolute;
          z-index: -1;
          border: 1px solid rgba(183, 213, 250, .12);
          border-radius: 50%;
          pointer-events: none;
        }

        .login-brand::before {
          width: 520px;
          height: 520px;
          right: -210px;
          top: 12%;
          box-shadow: 0 0 0 45px rgba(183, 213, 250, .025), 0 0 0 90px rgba(183, 213, 250, .018);
        }

        .login-brand::after {
          width: 300px;
          height: 300px;
          right: -100px;
          top: 27%;
        }

        .brand-logo {
          width: 48px;
          height: 48px;
          border-radius: 13px;
          background: linear-gradient(135deg, #42a5ff, #1765db);
          display: grid;
          place-items: center;
          font-size: 26px;
          font-weight: bold;
          box-shadow: 0 8px 25px #1674e955;
        }

        .login-brand h1,
        .mobile-brand h1 {
          margin: 15px 0 5px;
          font-size: 27px;
        }

        .brand-subtitle {
          margin: 0;
          font-size: 10px;
          letter-spacing: 3px;
          color: #a8c8f5;
        }

        .brand-content {
          margin: auto 0;
          max-width: 520px;
          padding: 65px 0;
        }

        .brand-tag {
          display: inline-block;
          padding: 10px 15px;
          border: 1px solid #ffffff30;
          border-radius: 30px;
          color: #a9d2ff;
          font-size: 11px;
          letter-spacing: 1px;
        }

        .brand-content h2 {
          font-size: clamp(34px, 4vw, 52px);
          line-height: 1.18;
          margin: 25px 0;
        }

        .brand-content h2 span {
          color: #65b6ff;
        }

        .brand-content > p {
          color: #c4d4ec;
          line-height: 1.8;
          font-size: 15px;
        }

        .brand-features {
          display: grid;
          gap: 22px;
          margin-top: 42px;
        }

        .feature {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .feature > span {
          width: 43px;
          height: 43px;
          border-radius: 12px;
          display: grid;
          place-items: center;
          background: #ffffff18;
          color: #70bdff;
          font-size: 23px;
        }

        .feature strong,
        .feature small {
          display: block;
        }

        .feature small {
          color: #b5c8e2;
          margin-top: 5px;
        }

        .brand-footer {
          color: #a6bad7;
        }

        .login-form-side {
          display: grid;
          place-items: center;
          padding: 40px;
          background:
            radial-gradient(ellipse at 50% 45%, rgba(255, 255, 255, .9), transparent 60%),
            #f4f7fc;
        }

        .login-card {
          width: 100%;
          max-width: 420px;
          background: white;
          border: 1px solid #e7edf5;
          border-radius: 20px;
          padding: 42px;
          box-shadow: 0 22px 65px rgba(28, 54, 91, .08), 0 2px 8px rgba(28, 54, 91, .035);
        }

        .mobile-brand {
          display: none;
        }

        .welcome-label {
          color: #2878db;
          font-size: 11px;
          font-weight: bold;
          letter-spacing: 2px;
          margin-bottom: 15px;
        }

        .login-card h2 {
          font-size: 29px;
          margin: 0;
          color: #15233e;
        }

        .form-description {
          color: #8290a5;
          font-size: 14px;
          margin: 12px 0 32px;
        }

        .login-card label {
          display: block;
          font-size: 13px;
          font-weight: bold;
          margin-bottom: 10px;
          color: #33415a;
        }

        .login-card input {
          width: 100%;
          height: 49px;
          border: 1px solid #dce3ed;
          border-radius: 9px;
          padding: 0 14px;
          font-size: 14px;
          outline: none;
          background: #fbfcfe;
          color: #17233d;
          margin-bottom: 23px;
        }

        .login-card input:focus {
          border-color: #3186e8;
          box-shadow: 0 0 0 3px #3186e81c;
        }

        .login-card input::placeholder {
          color: #a0acbc;
        }

        .password-field {
          position: relative;
        }

        .password-field input {
          padding-right: 65px;
        }

        .show-password {
          position: absolute;
          right: 12px;
          top: 14px;
          border: 0;
          background: transparent;
          color: #2878db;
          font-size: 12px;
          font-weight: bold;
          cursor: pointer;
        }

        .show-password:focus-visible,
        .login-submit:focus-visible {
          outline: 3px solid rgba(49, 134, 232, .35);
          outline-offset: 3px;
        }

        .login-submit {
          width: 100%;
          height: 50px;
          border: 0;
          border-radius: 9px;
          background: linear-gradient(100deg, #1765d1, #318ce9);
          color: white;
          font-size: 15px;
          font-weight: bold;
          cursor: pointer;
          box-shadow: 0 8px 18px #1765d133;
          transition: 0.2s;
        }

        .login-submit:hover {
          transform: translateY(-2px);
          box-shadow: 0 12px 24px #1765d144;
        }

        .login-submit:disabled {
          opacity: 0.6;
          cursor: wait;
          transform: none;
        }

        .login-error {
          background: #fff0f0;
          border: 1px solid #ffd0d0;
          color: #c62828;
          padding: 12px;
          border-radius: 8px;
          font-size: 13px;
          margin-bottom: 18px;
        }

        .secure-note {
          border-top: 1px solid #edf0f5;
          margin-top: 28px;
          padding-top: 22px;
          text-align: center;
          color: #8995a8;
          font-size: 11px;
        }

        .secure-note span {
          margin-right: 6px;
        }

        @media (max-width: 850px) {
          .login-page {
            grid-template-columns: 1fr;
          }

          .login-brand {
            display: none;
          }

          .login-form-side {
            min-height: 100vh;
            min-height: 100svh;
            align-content: center;
            padding: 30px 24px;
          }

          .mobile-brand {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 35px;
          }

          .mobile-brand h1 {
            margin: 0;
          }

          .mobile-brand .brand-logo {
            width: 42px;
            height: 42px;
          }
        }

        @media (max-width: 480px) {
          .login-card {
            max-width: 440px;
            padding: 32px 26px;
          }

          .login-card h2 {
            font-size: 25px;
            line-height: 1.2;
          }
        }

        @media (max-height: 700px) {
          .login-form-side {
            align-content: start;
            padding-top: 20px;
            padding-bottom: 20px;
          }

          .login-card {
            margin-block: 0;
          }

          .login-brand {
            padding-top: 35px;
            padding-bottom: 35px;
          }

          .brand-content {
            padding-block: 28px;
          }

          .brand-features {
            gap: 14px;
            margin-top: 25px;
          }
        }
      `}</style>
    </>
  );
}