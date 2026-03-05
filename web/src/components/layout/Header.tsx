import { Link, useLocation } from "react-router-dom";
import { Tv, LayoutDashboard, Radio, Trophy } from "lucide-react";

export function Header() {
  const location = useLocation();

  const links = [
    { to: "/", label: "Live", icon: Radio },
    { to: "/matches", label: "Matches", icon: Trophy },
    { to: "/channels", label: "Channels", icon: Tv },
    { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  ];

  return (
    <header className="border-b border-border bg-surface-2 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg">
          <Tv className="w-5 h-5 text-accent" />
          <span>Sports Stream</span>
        </Link>

        <nav className="flex items-center gap-1">
          {links.map(({ to, label, icon: Icon }) => {
            const active = location.pathname === to;
            return (
              <Link
                key={to}
                to={to}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-sm transition-colors ${
                  active
                    ? "bg-surface-3 text-text"
                    : "text-text-muted hover:text-text hover:bg-surface-3"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
