import { Fragment } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { QuickCreatePlaylist } from "./QuickCreatePlaylist";

const destinations = [
  {
    to: "/",
    label: "Início",
    path: "M3 10l9-7 9 7v10h-6v-7H9v7H3z",
    end: true,
  },
  { to: "/lists", label: "Listas", path: "M4 6h16M4 12h16M4 18h10" },
  {
    to: "/profile",
    label: "Perfil",
    path: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21v-2a8 8 0 0 1 16 0v2",
  },
];

export function MobileNavigation() {
  const { pathname } = useLocation();
  const profileActivity = pathname === "/ratings" || pathname === "/watching";
  return (
    <nav
      aria-label="Navegação principal mobile"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-white/15 bg-zinc-950/95 pb-[env(safe-area-inset-bottom)] shadow-2xl backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-lg grid-cols-4">
        {destinations.map(({ to, label, path, end }) => (
          <Fragment key={to}>
            {to === "/profile" && <QuickCreatePlaylist mobile />}
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-16 min-w-0 flex-col items-center justify-center gap-1 px-1 py-2 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-emerald-400 ${isActive || (to === "/profile" && profileActivity) ? "text-emerald-400" : "text-zinc-300 hover:text-white"}`
              }
              aria-label={label}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={path} />
              </svg>
              <span>{label}</span>
            </NavLink>
          </Fragment>
        ))}
      </div>
    </nav>
  );
}
