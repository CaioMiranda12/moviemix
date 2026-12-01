import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { catalogApi, type CatalogItem } from "../lib/catalog-api";

type CatalogPageProps = {
  email: string;
  onLogout: () => Promise<void>;
  loggingOut: boolean;
  logoutError: string;
};

function MediaCard({ item }: { item: CatalogItem }) {
  const location = useLocation();
  return (
    <Link
      to={`/${item.mediaType ?? "movie"}/${item.id}`}
      state={{ backgroundLocation: location }}
      className="cinema-card"
      aria-label={`Ver detalhes de ${item.title}`}
    >
      {item.posterPath ? (
        <img
          src={`https://image.tmdb.org/t/p/w342${item.posterPath}`}
          alt=""
          loading="lazy"
          width={342}
          height={513}
        />
      ) : (
        <span aria-hidden="true" className="cinema-placeholder">
          Pôster indisponível
        </span>
      )}
      <div className="cinema-card-info">
        <span className="text-xs text-emerald-300">
          {item.mediaType === "tv" ? "Série" : "Filme"}
        </span>
        <h3 className="line-clamp-2 font-semibold">{item.title}</h3>
        <p className="text-xs text-zinc-300">
          {item.releaseDate?.slice(0, 4) || "Sem data"} · ★{" "}
          {item.voteAverage.toFixed(1)}
        </p>
      </div>
    </Link>
  );
}

function MediaRail({ title, items }: { title: string; items: CatalogItem[] }) {
  const rail = useRef<HTMLDivElement>(null);
  function move(direction: number) {
    const element = rail.current;
    if (!element) return;
    element.scrollBy({
      left: direction * element.clientWidth * 0.8,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }
  if (!items.length) return null;
  return (
    <section className="mt-6" aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
        <div className="flex gap-2">
          <button
            type="button"
            className="cinema-arrow cinema-rail-arrow"
            aria-label={`Anterior: ${title}`}
            onClick={() => move(-1)}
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
              <path d="m15 5-7 7 7 7" />
            </svg>
          </button>
          <button
            type="button"
            className="cinema-arrow cinema-rail-arrow"
            aria-label={`Próximo: ${title}`}
            onClick={() => move(1)}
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
              <path d="m9 5 7 7-7 7" />
            </svg>
          </button>
        </div>
      </div>
      <div ref={rail} className="cinema-rail">
        {items.map((item) => (
          <MediaCard
            key={`${item.mediaType ?? "movie"}-${item.id}`}
            item={item}
          />
        ))}
      </div>
    </section>
  );
}

export function CatalogPage({
  email,
  onLogout,
  loggingOut,
  logoutError,
}: CatalogPageProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [submitted, setSubmitted] = useState("");
  const [movies, setMovies] = useState<CatalogItem[]>([]);
  const [series, setSeries] = useState<CatalogItem[]>([]);
  const [results, setResults] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const searchButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (searchOpen) input.current?.focus();
  }, [searchOpen]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const request = submitted
      ? catalogApi.smartSearch(submitted).then((items) => {
          if (active) setResults(items);
        })
      : Promise.all([catalogApi.trending(), catalogApi.popularSeries()]).then(
          ([films, shows]) => {
            if (active) {
              setMovies(films);
              setSeries(shows);
            }
          },
        );
    request
      .catch(() => {
        if (active)
          setError("Não foi possível carregar o catálogo. Tente novamente.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [submitted, retry]);

  function closeSearch() {
    setSearchOpen(false);
    setQuery("");
    setSubmitted("");
    searchButton.current?.focus();
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    if (value.length < 2 || value.length > 100) return;
    setSubmitted(value);
    if (value === submitted) setRetry((previous) => previous + 1);
  }

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-4 py-4 pb-28 sm:px-8 md:pb-8">
      <a href="#catalog-content" className="skip-link">
        Pular para o conteúdo
      </a>
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex w-full items-center justify-between gap-3 md:w-auto md:justify-start">
          <Link
            to="/"
            onClick={closeSearch}
            className="text-2xl font-bold text-emerald-400"
          >
            MovieMix
          </Link>
          <button
            ref={searchButton}
            type="button"
            aria-label="Abrir busca"
            aria-expanded={searchOpen}
            aria-controls="catalog-search"
            onClick={() => (searchOpen ? closeSearch() : setSearchOpen(true))}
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
            to="/my-list"
            className="rounded-xl border border-emerald-400/50 px-4 py-2 text-sm font-medium text-emerald-400 hover:bg-white/10"
          >
            ♥ Minha Lista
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
      <section
        id="catalog-content"
        tabIndex={-1}
        className="py-2"
        aria-busy={loading}
      >
        <h1 className="sr-only">Catálogo de filmes e séries</h1>
        {loading ? (
          <p role="status" className="py-8 text-zinc-400">
            Carregando...
          </p>
        ) : error ? (
          <div className="py-8">
            <p role="alert">{error}</p>
            <button
              type="button"
              className="mt-3 rounded-xl border border-white/20 px-4 py-2"
              onClick={() => setRetry((previous) => previous + 1)}
            >
              Tentar novamente
            </button>
          </div>
        ) : submitted ? (
          <>
            <MediaRail
              title={`Resultados para “${submitted}”`}
              items={results}
            />
            {!results.length && (
              <p className="py-8 text-zinc-400">Nenhum resultado encontrado.</p>
            )}
          </>
        ) : (
          <>
            <MediaRail title="Filmes em alta" items={movies} />
            <MediaRail title="Séries populares" items={series} />
            {!movies.length && !series.length && (
              <p className="py-8 text-zinc-400">Nenhum resultado encontrado.</p>
            )}
          </>
        )}
      </section>
    </main>
  );
}
