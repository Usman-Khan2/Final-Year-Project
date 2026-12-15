import {
  Building2,
  HardHat,
  House,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Brand } from "./Brand";

export function Showcase({ mode }: { mode: "register" | "login" }) {
  const register = mode === "register";
  return (
    <section className="showcase">
      <div className="showcase-orbit orbit-one" />
      <div className="showcase-orbit orbit-two" />
      <Brand light />
      <div className="showcase-copy">
        <span className="eyebrow">
          <Sparkles size={15} /> A better way to find your place
        </span>
        <h1>
          {register ? (
            <>
              Find your perfect place <span>with Homezy</span>
            </>
          ) : (
            <>
              Welcome <span>back!</span>
            </>
          )}
        </h1>
        <p>
          {register
            ? "Rent. Stay. Build. All in one place."
            : "Sign in to continue exploring homes, hostels and services."}
        </p>
      </div>
      <div className="feature-grid">
        <div className="feature-tile">
          <House />
          <span>
            Properties &<br />
            Hostels
          </span>
        </div>
        <div className="feature-tile">
          <HardHat />
          <span>
            Contractor
            <br />
            Services
          </span>
        </div>
        <div className="feature-tile">
          <Building2 />
          <span>
            Construction
            <br />
            Tracking
          </span>
        </div>
        <div className="feature-tile">
          <ShieldCheck />
          <span>
            Secure &<br />
            Private
          </span>
        </div>
      </div>
      <div className="showcase-bottom">
        <span>
          <MapPin size={16} /> Made for Pakistan
        </span>
        <span>Find. Connect. Manage.</span>
      </div>
    </section>
  );
}
