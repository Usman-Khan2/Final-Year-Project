import { useState, type FormEvent } from "react";
import { Avatar, Button, Card } from "@heroui/react";
import {
  Building2,
  House,
  KeyRound,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { Brand } from "../components/Brand";
import { Field } from "../components/Field";
import { api } from "../lib/api";
import { MarketplaceWorkspace } from "../components/MarketplaceWorkspace";
import { SprintThreeWorkspace } from "../components/SprintThreeWorkspace";
import type { User } from "../types";

export function Dashboard({
  user,
  onLogout,
  onUpdate,
}: {
  user: User;
  onLogout: () => void;
  onUpdate: (user: User) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [displayName, setDisplayName] = useState(user.displayName);
  const [phone, setPhone] = useState(user.phone);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await api("/profile", {
        method: "PATCH",
        body: JSON.stringify({ displayName, phone }),
      });
      const updated = { ...user, displayName, phone };
      onUpdate(updated);
      setEditing(false);
      setMessage("Your profile has been updated.");
    } catch (caught) {
      setMessage(
        caught instanceof Error
          ? caught.message
          : "Profile could not be updated.",
      );
    } finally {
      setBusy(false);
    }
  };
  return (
    <main className="dashboard-shell">
      <aside className="sidebar">
        <Brand />
        <div className="workspace-label">WORKSPACE</div>
        <nav>
          <a className="side-link active" href="#overview">
            <Building2 size={18} />
            Overview
          </a>
          <a className="side-link" href="#profile">
            <UserRound size={18} />
            My profile
          </a>
          <div className="side-link disabled">
            <House size={18} />
            My listings <span>Coming soon</span>
          </div>
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-note">
            <ShieldCheck size={18} />
            <span>
              Your data is private
              <br />
              and protected
            </span>
          </div>
          <Button
            variant="secondary"
            className="logout-button"
            onPress={onLogout}
          >
            Sign out
          </Button>
        </div>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-header">
          <div>
            <span className="auth-kicker">HOMEZY WORKSPACE</span>
            <h1>
              Welcome
              {user.displayName
                ? `, ${user.displayName.split(" ")[0]}`
                : " to Homezy"}
            </h1>
          </div>
          <Avatar
            className="user-avatar"
            aria-label={user.displayName || user.email}
          >
            {user.displayName?.slice(0, 1).toUpperCase() ||
              user.email.slice(0, 1).toUpperCase()}
          </Avatar>
        </header>
        <Card className="welcome-card">
          <div className="welcome-decoration">
            <House size={76} />
          </div>
          <span className="welcome-tag">
            <Sparkles size={14} /> YOUR ACCOUNT IS READY
          </span>
          <h2>Make yourself at home.</h2>
          <p>
            Your {user.roleLabel.toLowerCase()} workspace is ready. Homezy
            brings rentals, hostels and property services together in one place.
          </p>
          <div className="role-badge">
            <span className="role-dot" />
            {user.roleLabel}
          </div>
        </Card>
        <MarketplaceWorkspace user={user} />
        <SprintThreeWorkspace user={user} />
        <div className="section-heading">
          <div>
            <span className="auth-kicker">ACCOUNT SETTINGS</span>
            <h2>Profile details</h2>
          </div>
          <Button variant="secondary" onPress={() => setEditing(!editing)}>
            {editing ? "Cancel" : "Edit profile"}
          </Button>
        </div>
        <Card className="profile-card">
          {editing ? (
            <form className="profile-form" onSubmit={save}>
              <Field
                label="Full name"
                name="displayName"
                placeholder="Your full name"
                value={displayName}
                onChange={setDisplayName}
                autoComplete="name"
              />
              <Field
                label="Email address"
                name="email"
                type="email"
                placeholder="you@example.com"
                value={user.email}
                onChange={() => undefined}
                autoComplete="email"
              />
              <Field
                label="Phone number"
                name="phone"
                type="tel"
                placeholder="Add a phone number"
                value={phone}
                onChange={setPhone}
                autoComplete="tel"
              />
              {message && <p className="status-message">{message}</p>}
              <Button
                type="submit"
                className="primary-action"
                isDisabled={busy}
              >
                {busy ? "Saving…" : "Save changes"}
              </Button>
            </form>
          ) : (
            <div className="profile-details">
              <div>
                <span>Full name</span>
                <strong>{user.displayName || "Not set"}</strong>
              </div>
              <div>
                <span>Email address</span>
                <strong>{user.email}</strong>
              </div>
              <div>
                <span>Phone number</span>
                <strong>{user.phone || "Not set"}</strong>
              </div>
              <div>
                <span>Account type</span>
                <strong>{user.roleLabel}</strong>
              </div>
              {message && <p className="status-message">{message}</p>}
            </div>
          )}
        </Card>
        <p className="dashboard-footnote">
          <KeyRound size={15} /> Your account details are visible only to you.
        </p>
      </section>
    </main>
  );
}
