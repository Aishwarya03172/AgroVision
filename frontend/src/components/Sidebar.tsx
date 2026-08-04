import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Sprout,
  Leaf,
  CloudSun,
  LineChart,
  Landmark,
  Sparkles,
} from "lucide-react";
import { useAuth } from "@/auth/useAuth";
import { cn, roleHomePath } from "@/utils";

const links = [
  { label: "Dashboard", icon: LayoutDashboard, to: "home" as const },
  { label: "Farms", icon: Sprout, to: "/farms" },
  { label: "Crops", icon: Leaf, to: "/crops" },
  { label: "Weather", icon: CloudSun, to: "/weather" },
  { label: "Market", icon: LineChart, to: "/market" },
  { label: "Schemes", icon: Landmark, to: "/schemes" },
  { label: "AI Predictions", icon: Sparkles, to: "/ai" },
];

export function Sidebar() {
  const { user } = useAuth();
  const home = user ? roleHomePath(user.role) : "/login";

  return (
    <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950 md:block">
      <nav className="flex flex-col gap-1 p-3">
        {links.map((link) => {
          const Icon = link.icon;
          const href = link.to === "home" ? home : link.to;
          return (
            <NavLink
              key={link.label}
              to={href}
              end={link.to === "home"}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition",
                  isActive
                    ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
                    : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-900"
                )
              }
            >
              <Icon className="h-4 w-4" />
              {link.label}
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
