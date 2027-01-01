import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@heroui/react";
import { ArrowRight, Check, Eye, EyeOff, X } from "lucide-react";
import { AuthLayout } from "../components/AuthLayout";
import { Field } from "../components/Field";
import { api } from "../lib/api";
import type { User } from "../types";

export function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await api<{ user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password, rememberMe: remember }),
      });
      onLogin(result.user);
      navigate("/dashboard");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Login could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <AuthLayout mode="login">
      <div className="auth-heading">
        <span className="auth-kicker">YOUR HOMEZY SPACE</span>
        <h2>Login to Homezy</h2>
        <p>Enter your details to access your account.</p>
      </div>
      <form className="auth-form login-form" onSubmit={submit}>
        <Field
          label="Email address"
          name="email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={setEmail}
          autoComplete="email"
        />
        <Field
          label="Password"
          name="password"
          type={visible ? "text" : "password"}
          placeholder="Enter your password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
          trailing={
            <button
              className="field-action"
              type="button"
              onClick={() => setVisible(!visible)}
              aria-label={visible ? "Hide password" : "Show password"}
            >
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          }
        />
        <div className="login-options">
          <label className="remember-option">
            <input
              type="checkbox"
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
            />
            <span className="fake-check">
              <Check size={13} />
            </span>
            Remember me
          </label>
          <button
            type="button"
            className="text-link"
            onClick={() =>
              setError(
                "Password reset will be available when email delivery is configured.",
              )
            }
          >
            Forgot password?
          </button>
        </div>
        {error && (
          <div className="error-message" role="alert">
            <X size={16} />
            {error}
          </div>
        )}
        <Button type="submit" className="primary-action" isDisabled={busy}>
          {busy ? (
            "Signing in…"
          ) : (
            <>
              Login <ArrowRight size={18} />
            </>
          )}
        </Button>
        <div className="auth-switch">
          Don’t have an account? <Link to="/register">Register now</Link>
        </div>
      </form>
    </AuthLayout>
  );
}
