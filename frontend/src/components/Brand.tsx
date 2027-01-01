import { Link } from "react-router-dom";
import { House } from "lucide-react";

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      className={`brand ${light ? "brand-light" : ""}`}
      to="/register"
      aria-label="Homezy home"
    >
      <span className="brand-mark">
        <House size={23} strokeWidth={2.5} />
      </span>
      <span>Homezy</span>
    </Link>
  );
}
