import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Label, Radio, RadioGroup } from "@heroui/react";
import {
  ArrowRight,
  Building2,
  Check,
  Eye,
  EyeOff,
  HardHat,
  House,
  UserRound,
  X,
} from "lucide-react";
import { AuthLayout } from "../components/AuthLayout";
import { Field } from "../components/Field";
import { api } from "../lib/api";
import type { Registration, User } from "../types";

export function RegisterPage({ onLogin }: { onLogin: (user: User) => void }) {
  const navigate = useNavigate();
  const [form, setForm] = useState<Registration>({
    displayName: "",
    email: "",
    phone: "",
    password: "",
    role: "TENANT",
  });
  const [confirm, setConfirm] = useState("");
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const update = (key: keyof Registration, value: string) =>
    setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    if (form.password !== confirm) {
      setError("Your passwords do not match.");
      return;
    }
    if (form.password.length < 10) {
      setError("Use at least 10 characters for your password.");
      return;
    }
    setBusy(true);
    try {
      const result = await api<{ user: User }>("/auth/register", {
        method: "POST",
        body: JSON.stringify(form),
      });
      onLogin(result.user);
      navigate("/dashboard");
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Registration could not be completed.",
      );
    } finally {
      setBusy(false);
    }
  };
  const roles = [
    { value: "TENANT", title: "Tenant", icon: UserRound },
    { value: "LANDLORD", title: "Landlord", icon: House },
    { value: "HOSTEL_MANAGER", title: "Hostel manager", icon: Building2 },
    { value: "CONTRACTOR", title: "Contractor", icon: HardHat },
  ];
  return (
    <AuthLayout mode="register">
      <div className="auth-heading">
        <span className="auth-kicker">START YOUR HOMEZY JOURNEY</span>
        <h2>Create your account</h2>
        <p>Join Homezy and explore more possibilities.</p>
      </div>
      <form className="auth-form" onSubmit={submit}>
        <div className="field-row">
          <Field
            label="Full name"
            name="displayName"
            placeholder="Your full name"
            value={form.displayName}
            onChange={(v) => update("displayName", v)}
            autoComplete="name"
          />
          <Field
            label="Email address"
            name="email"
            type="email"
            placeholder="you@example.com"
            value={form.email}
            onChange={(v) => update("email", v)}
            autoComplete="email"
          />
        </div>
        <Field
          label="Phone number"
          name="phone"
          type="tel"
          placeholder="+92 300 1234567"
          value={form.phone}
          onChange={(v) => update("phone", v)}
          autoComplete="tel"
        />
        <div className="field-row">
          <Field
            label="Password"
            name="password"
            type={visible ? "text" : "password"}
            placeholder="At least 10 characters"
            value={form.password}
            onChange={(v) => update("password", v)}
            autoComplete="new-password"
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
          <Field
            label="Confirm password"
            name="confirmPassword"
            type={visible ? "text" : "password"}
            placeholder="Re-enter password"
            value={confirm}
            onChange={setConfirm}
            autoComplete="new-password"
          />
        </div>
        <RadioGroup
          aria-label="Select your role"
          name="role"
          value={form.role}
          onChange={(value) => update("role", value)}
          className="role-group"
        >
          <Label>Select your role</Label>
          <div className="role-grid">
            {roles.map(({ value, title, icon: Icon }) => (
              <Radio key={value} value={value} className="role-choice">
                <Radio.Content>
                  <Radio.Control>
                    <Radio.Indicator>
                      <Check size={13} />
                    </Radio.Indicator>
                  </Radio.Control>
                  <span className="role-icon">
                    <Icon size={21} />
                  </span>
                  <span className="role-title">{title}</span>
                </Radio.Content>
              </Radio>
            ))}
          </div>
        </RadioGroup>
        {error && (
          <div className="error-message" role="alert">
            <X size={16} />
            {error}
          </div>
        )}
        <Button type="submit" className="primary-action" isDisabled={busy}>
          {busy ? (
            "Creating account…"
          ) : (
            <>
              Create account <ArrowRight size={18} />
            </>
          )}
        </Button>
        <div className="auth-switch">
          Already have an account? <Link to="/login">Log in</Link>
        </div>
      </form>
    </AuthLayout>
  );
}
