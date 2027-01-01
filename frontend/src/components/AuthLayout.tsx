import type { ReactNode } from "react";
import { Brand } from "./Brand";
import { Showcase } from "./Showcase";

export function AuthLayout({
  mode,
  children,
}: {
  mode: "register" | "login";
  children: ReactNode;
}) {
  return (
    <main className={`auth-layout ${mode}`}>
      <Showcase mode={mode} />
      <section className="auth-panel">
        <div className="auth-mobile-brand">
          <Brand />
        </div>
        <div className="auth-content">{children}</div>
        <p className="legal-line">
          By continuing, you agree to our <a href="#terms">Terms of Service</a>{" "}
          and <a href="#privacy">Privacy Policy</a>.
        </p>
      </section>
    </main>
  );
}
