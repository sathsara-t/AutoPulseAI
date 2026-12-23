import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Car, Gauge, LayoutDashboard, LogOut, Shield, Sparkles } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useNotifications } from "../context/NotificationContext";
import Logo from "./Logo";
import NotificationBell from "./NotificationBell";
import ThemeToggle from "./ThemeToggle";

const customerLinks = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/garage", label: "My Garage", icon: Car },
  { to: "/ai", label: "AI Advisor", icon: Sparkles },
  { to: "/book", label: "Book Service", icon: Gauge },
];

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const { toast } = useNotifications();
  const navigate = useNavigate();
  const links = isAdmin ? [{ to: "/admin", label: "Admin", icon: Shield }] : customerLinks;

  return (
    <div className="min-h-screen bg-canvas md:flex">
      <aside className="hidden w-64 shrink-0 flex-col bg-carbon px-5 py-6 text-white md:flex">
        <Logo to="/" light stacked />
        <nav className="mt-8 flex flex-1 flex-col gap-2">
          {links.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `btn justify-start ${isActive ? "bg-amber text-carbon" : "text-slate-200 hover:bg-white/10"}`
                }
              >
                <Icon size={16} /> {link.label}
              </NavLink>
            );
          })}
        </nav>
        <div className="border-t border-white/10 pt-4">
          <p className="text-sm font-medium">{user?.name}</p>
          <p className="text-xs capitalize text-slate-400">{user?.role}</p>
        </div>
      </aside>

      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-line bg-panel/90 backdrop-blur">
          <div className="flex items-center justify-between gap-4 px-4 py-4 md:px-8">
            <div className="md:hidden">
              <Logo to="/" compact />
            </div>
            <p className="hidden text-sm text-mist md:block">Precision workshop dashboard</p>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <NotificationBell />
              <button
                className="btn-ghost px-3"
                onClick={() => {
                  logout();
                  navigate("/login");
                }}
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
          <nav className="flex gap-2 overflow-auto px-4 pb-3 md:hidden">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                className={({ isActive }) =>
                  `btn whitespace-nowrap ${isActive ? "bg-amber text-carbon" : "btn-ghost"}`
                }
              >
                {link.label}
              </NavLink>
            ))}
          </nav>
        </header>
        <main className="flex-1 px-4 py-8 md:px-8">
          <Outlet />
        </main>
      </div>

      {toast && (
        <div className="fixed bottom-5 right-5 z-40 max-w-sm rounded-2xl border border-amber/40 bg-panel px-4 py-3 shadow-glow">
          <p className="text-sm font-semibold text-fg">{toast.title}</p>
          <p className="text-xs text-mist">{toast.message}</p>
        </div>
      )}
    </div>
  );
}
