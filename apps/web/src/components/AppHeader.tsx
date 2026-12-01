import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";

type AppHeaderProps = {
  email: string;
  pathname: string;
  search: string;
  onLogout: () => Promise<void>;
  loggingOut: boolean;
  logoutError: string;
};

export function AppHeader({
  email,
  pathname,
  search,
  onLogout,
  loggingOut,
  logoutError,
}: AppHeaderProps) {
  const navigate = useNavigate();
  const submitted =
    pathname === "/" ? (new URLSearchParams(search).get("q") ?? "").trim() : "";
  const [searchOpen, setSearchOpen] = useState(Boolean(submitted));
  const [query, setQuery] = useState(submitted);
  const input = useRef<HTMLInputElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setQuery(submitted);
    setSearchOpen(Boolean(submitted));
  }, [pathname, submitted]);

  function openSearch() {
    setSearchOpen(true);
  }

  useEffect(() => {
    if (searchOpen) input.current?.focus();
  }, [searchOpen]);

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
    if (submitted) navigate("/");
    searchButton.current?.focus();
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (value.length < 2 || value.length > 100) return;
    navigate({
      pathname: "/",
      search: new URLSearchParams({ q: value }).toString(),
    });
    setSearchOpen(true);
  }

  return (
    <div className="sticky top-0 z-30 border-b border-white/10 bg-zinc-950/95 shadow-lg backdrop-blur-md md:static">
      <div className="mx-auto max-w-[1600px] px-4 py-3 sm:px-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex w-full items-center gap-3 md:w-auto">
            <Link
              to="/"
              onClick={() => {
                setSearchOpen(false);
                setQuery("");
              }}
              className="mr-auto text-2xl font-bold text-emerald-400"
            >
              MovieMix
            </Link>
            <NavLink
              to="/my-list"
              aria-label="Favoritos"
              onClick={() => {
                setSearchOpen(false);
                setQuery("");
              }}
              className={({ isActive }) =>
                `cinema-arrow cinema-rail-arrow ${isActive ? "header-favorite-active" : ""}`
              }
            >
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z" />
              </svg>
            </NavLink>
            <button
              ref={searchButton}
              type="button"
              aria-label={searchOpen ? "Ocultar busca" : "Abrir busca"}
              aria-expanded={searchOpen}
              aria-controls={searchOpen ? "catalog-search" : undefined}
              onClick={() => (searchOpen ? closeSearch() : openSearch())}
              className="cinema-arrow cinema-rail-arrow"
            >
              <svg
                aria-hidden="true"
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="10.5" cy="10.5" r="6.5" />
                <path d="m16 16 5 5" />
              </svg>
            </button>
          </div>
          <span className="sr-only">Conectado como {email}</span>
          <nav
            aria-label="Navegação da conta"
            className="hidden w-full flex-wrap items-center gap-2 md:flex md:w-auto md:gap-3"
          >
            <Link
              to="/profile"
              className="rounded-xl border border-sky-400/40 px-4 py-2 text-sm font-medium text-sky-300 hover:bg-white/10"
            >
              Meu perfil
            </Link>
            <Link
              to="/ratings"
              className="rounded-xl border border-amber-400/40 px-4 py-2 text-sm font-medium text-amber-300 hover:bg-white/10"
            >
              ★ Minhas avaliações
            </Link>
            <Link
              to="/watching"
              className="rounded-xl border border-white/15 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-white/10"
            >
              ◷ Acompanhamento
            </Link>
            <Link
              to="/lists"
              className="rounded-xl border border-emerald-400/50 px-4 py-2 text-sm font-medium text-emerald-400 hover:bg-white/10"
            >
              Minhas listas
            </Link>
            <button
              type="button"
              onClick={() => void onLogout()}
              disabled={loggingOut}
              className="rounded-xl border border-white/15 px-4 py-2 text-sm font-medium hover:bg-white/10 disabled:opacity-60"
            >
              {loggingOut ? "Saindo..." : "Sair"}
            </button>
          </nav>
        </header>
        {logoutError && (
          <p role="alert" className="mt-4 text-sm text-red-400">
            {logoutError}
          </p>
        )}
        {searchOpen && (
          <form
            id="catalog-search"
            onSubmit={handleSearch}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeSearch();
            }}
            className="mt-4 flex flex-wrap items-center gap-2"
          >
            <label htmlFor="catalog-query" className="sr-only">
              Buscar título
            </label>
            <input
              ref={input}
              id="catalog-query"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              minLength={2}
              maxLength={100}
              required
              placeholder="Buscar filmes ou séries..."
              className="min-w-0 flex-1 rounded-xl border border-white/20 bg-zinc-900 px-4 py-3"
            />
            <button
              type="submit"
              className="rounded-xl bg-emerald-400 px-4 py-3 font-semibold text-zinc-950"
            >
              Buscar
            </button>
            <button
              type="button"
              onClick={closeSearch}
              className="cinema-arrow cinema-rail-arrow"
              aria-label="Fechar busca"
            >
              <svg
                aria-hidden="true"
                focusable="false"
                width="24"
                height="24"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m6 6 12 12M18 6 6 18" />
              </svg>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
