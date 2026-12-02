import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { QuickCreatePlaylist } from "./QuickCreatePlaylist";

const groups = [
  {
    label: "Biblioteca",
    links: [
      { to: "/", label: "Início", icon: "M3 10l9-7 9 7v10h-6v-7H9v7H3z" },
      {
        to: "/my-list",
        label: "Favoritos",
        icon: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
      },
      { to: "/lists", label: "Minhas listas", icon: "M4 6h16M4 12h16M4 18h10" },
    ],
  },
  {
    label: "Acompanhamento",
    links: [
      {
        to: "/watching?status=WATCHING",
        label: "Estou assistindo",
        icon: "M8 5v14l12-7z",
      },
      {
        to: "/watching?status=WANT_TO_WATCH",
        label: "Quero assistir",
        icon: "M6 3h12v18l-6-4-6 4z",
      },
      {
        to: "/watching?status=WATCHED",
        label: "Já assisti",
        icon: "M4 12l5 5L20 6",
      },
      {
        to: "/ratings",
        label: "Minhas avaliações",
        icon: "M12 3l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
      },
    ],
  },
  {
    label: "Minha atividade",
    links: [
      {
        to: "/profile/statistics",
        label: "Estatísticas",
        icon: "M4 3v17h17M8 16v-5m5 5V6m5 10V9",
      },
    ],
  },
  {
    label: "Conta",
    links: [
      {
        to: "/profile",
        label: "Meu perfil",
        icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21v-2a8 8 0 0 1 16 0v2",
      },
    ],
  },
];

function activeRoute(to: string, pathname: string, search: string) {
  const [path, query] = to.split("?");
  if (query) {
    const status = new URLSearchParams(search).get("status");
    return (
      pathname === path && status === new URLSearchParams(query).get("status")
    );
  }
  return (
    pathname === path || (path === "/lists" && pathname.startsWith("/lists/"))
  );
}

export function DesktopSidebar({
  pathname,
  search,
}: {
  pathname: string;
  search: string;
}) {
  const [mode, setMode] = useState(() => {
    try {
      const value = localStorage.getItem("moviemix:sidebar");
      if (value === "expanded" || value === "compact") return value;
    } catch {
      /* storage may be unavailable */
    }
    return "auto";
  });
  const [wide, setWide] = useState(() => window.innerWidth >= 1280);
  useEffect(() => {
    const resize = () => setWide(window.innerWidth >= 1280);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  const expanded = mode === "expanded" || (mode === "auto" && wide);
  function toggle() {
    const next = expanded ? "compact" : "expanded";
    setMode(next);
    try {
      localStorage.setItem("moviemix:sidebar", next);
    } catch {
      /* preference is optional */
    }
  }
  return (
    <aside className="desktop-sidebar" data-mode={mode}>
      <div className="flex items-center justify-between gap-2 px-2 py-3">
        <Link
          to="/"
          aria-label="MovieMix"
          className="sidebar-label text-xl font-bold text-emerald-400"
        >
          MovieMix
        </Link>
        <button
          type="button"
          onClick={toggle}
          aria-expanded={expanded}
          aria-controls="sidebar-destinations"
          className="sidebar-toggle rounded-lg p-2 hover:bg-white/10"
          aria-label="Expandir ou recolher navegação"
          title="Expandir ou recolher navegação"
        >
          <svg
            aria-hidden="true"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          >
            <rect x="3" y="4" width="18" height="16" rx="3" />
            <path d="M9 4v16m5-11 3 3-3 3" />
          </svg>
        </button>
      </div>
      <nav
        id="sidebar-destinations"
        aria-label="Navegação lateral"
        className="flex flex-1 flex-col gap-3"
      >
        {groups.map((group) => (
          <section
            key={group.label}
            className={`border-t border-white/10 pt-3 ${group.label === "Conta" ? "mt-auto" : ""}`}
            aria-label={group.label}
          >
            <p className="sidebar-label mb-2 px-3 text-xs uppercase tracking-wide text-zinc-400">
              {group.label}
            </p>
            {group.label === "Conta" && (
              <div className="mb-3">
                <QuickCreatePlaylist sidebar />
              </div>
            )}
            {group.links.map((item) => {
              const active = activeRoute(item.to, pathname, search);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  aria-label={item.label}
                  title={item.label}
                  aria-current={active ? "page" : undefined}
                  className={`sidebar-link flex min-h-11 items-center gap-3 rounded-xl border-l-2 px-3 py-2 text-sm font-medium ${active ? "border-emerald-400 bg-emerald-400/10 text-emerald-300" : "border-transparent text-zinc-300 hover:bg-white/5 hover:text-white"}`}
                >
                  <svg
                    aria-hidden="true"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="shrink-0"
                  >
                    <path d={item.icon} />
                  </svg>
                  <span className="sidebar-label whitespace-nowrap">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </section>
        ))}
      </nav>
    </aside>
  );
}
