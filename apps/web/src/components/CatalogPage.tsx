import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import {
  catalogApi,
  type CatalogItem,
  type CatalogPage as CatalogPageData,
} from "../lib/catalog-api";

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

function MediaRail({
  title,
  items,
  initialPage,
  loadPage,
}: {
  title: string;
  items: CatalogItem[];
  initialPage?: CatalogPageData;
  loadPage?: (page: number) => Promise<CatalogPageData>;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const [extra, setExtra] = useState<CatalogItem[]>([]);
  const [page, setPage] = useState(initialPage?.page ?? 1);
  const [hasMore, setHasMore] = useState(initialPage?.hasMore ?? false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pageError, setPageError] = useState(false);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const pending = useRef(false);
  const nextPage = useRef((initialPage?.page ?? 1) + 1);
  const canLoad = useRef(initialPage?.hasMore ?? false);
  const mounted = useRef(false);
  const advanceAfterLoad = useRef(false);
  const lastScroll = useRef(0);
  const known = new Set<string>();
  const allItems = [...items, ...extra].filter((item) => {
    const key = `${item.mediaType ?? "movie"}-${item.id}`;
    if (known.has(key)) return false;
    known.add(key);
    return true;
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  function scrollForward(element: HTMLDivElement, direction: number) {
    element.scrollBy({
      left: direction * element.clientWidth * 0.8,
      behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }

  useLayoutEffect(() => {
    const element = rail.current;
    if (!element) return;
    const update = () => {
      setAtStart(element.scrollLeft <= 1);
      setAtEnd(
        element.scrollWidth - element.clientWidth - element.scrollLeft <= 1,
      );
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [items.length, extra.length]);

  useEffect(() => {
    if (!loadingMore && advanceAfterLoad.current) {
      advanceAfterLoad.current = false;
      const element = rail.current;
      if (element && !pageError) scrollForward(element, 1);
    }
  }, [loadingMore, pageError, page]);

  async function loadMore() {
    if (!loadPage || !canLoad.current || pending.current) return;
    pending.current = true;
    setLoadingMore(true);
    setPageError(false);
    try {
      // Popular movies can overlap weekly trending. Skip a few duplicate-only
      // pages automatically, but bound each interaction to avoid request loops.
      for (let attempt = 0; attempt < 3 && canLoad.current; attempt++) {
        const requestedPage = nextPage.current;
        const next = await loadPage(requestedPage);
        if (next.page !== requestedPage) throw new Error("Página inesperada");
        if (!mounted.current) return;
        const additions = next.results.filter((item) => {
          const key = `${item.mediaType ?? "movie"}-${item.id}`;
          if (known.has(key)) return false;
          known.add(key);
          return true;
        });
        nextPage.current = next.page + 1;
        canLoad.current = next.hasMore;
        setPage(next.page);
        setHasMore(next.hasMore);
        if (additions.length) {
          setExtra((previous) => [...previous, ...additions]);
          break;
        }
      }
    } catch {
      if (mounted.current) setPageError(true);
    } finally {
      pending.current = false;
      if (mounted.current) setLoadingMore(false);
    }
  }

  function handleScroll() {
    const element = rail.current;
    if (!element) return;
    const remaining =
      element.scrollWidth - element.clientWidth - element.scrollLeft;
    const forward = element.scrollLeft > lastScroll.current;
    lastScroll.current = element.scrollLeft;
    if (!forward) advanceAfterLoad.current = false;
    setAtStart(element.scrollLeft <= 1);
    setAtEnd(remaining <= 1);
    if (
      forward &&
      remaining <= Math.max(320, element.clientWidth * 0.75) &&
      !pageError
    )
      void loadMore();
  }

  function move(direction: number) {
    const element = rail.current;
    if (!element) return;
    const remaining =
      element.scrollWidth - element.clientWidth - element.scrollLeft;
    if (direction < 0) advanceAfterLoad.current = false;
    if (
      direction > 0 &&
      hasMore &&
      remaining <= Math.max(320, element.clientWidth * 1.55)
    ) {
      if (remaining <= 1) advanceAfterLoad.current = true;
      void loadMore();
    }
    scrollForward(element, direction);
  }
  if (!allItems.length && !hasMore) return null;
  return (
    <section className="mt-6" aria-label={title}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold sm:text-2xl">{title}</h2>
        <div className="flex gap-2">
          <button
            type="button"
            className="cinema-arrow cinema-rail-arrow"
            aria-label={`Anterior: ${title}`}
            disabled={atStart}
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
            disabled={atEnd && !hasMore}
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
      <div ref={rail} className="cinema-rail" onScroll={handleScroll}>
        {allItems.map((item) => (
          <MediaCard
            key={`${item.mediaType ?? "movie"}-${item.id}`}
            item={item}
          />
        ))}
      </div>
      {loadingMore && (
        <p role="status" className="text-sm text-zinc-400">
          Carregando mais títulos…
        </p>
      )}
      {atEnd && hasMore && !loadingMore && !pageError && (
        <button
          type="button"
          className="rounded-xl border border-white/20 px-3 py-2 text-sm"
          onClick={() => void loadMore()}
        >
          Carregar mais
        </button>
      )}
      {pageError && (
        <div className="flex items-center gap-3 text-sm">
          <p role="alert">Não foi possível carregar mais títulos.</p>
          <button
            type="button"
            className="rounded-xl border border-white/20 px-3 py-2"
            onClick={() => void loadMore()}
          >
            Tentar novamente
          </button>
        </div>
      )}
    </section>
  );
}

export function CatalogPage() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const submitted = (searchParams.get("q") ?? "").trim();
  const [movies, setMovies] = useState<CatalogPageData>({
    results: [],
    page: 1,
    hasMore: false,
  });
  const [series, setSeries] = useState<CatalogPageData>({
    results: [],
    page: 1,
    hasMore: false,
  });
  const [results, setResults] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const request = submitted
      ? catalogApi.smartSearch(submitted).then((items) => {
          if (active) setResults(items);
        })
      : Promise.all([
          catalogApi.movieRailPage(1),
          catalogApi.popularSeriesPage(1),
        ]).then(([films, shows]) => {
          if (active) {
            setMovies(films);
            setSeries(shows);
          }
        });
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
  }, [submitted, retry, location.key]);

  return (
    <main className="mx-auto min-h-screen max-w-[1600px] px-4 py-4 pb-28 sm:px-8 md:pb-8">
      <a href="#catalog-content" className="skip-link">
        Pular para o conteúdo
      </a>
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
            <MediaRail
              title="Filmes em alta e populares"
              items={movies.results}
              initialPage={movies}
              loadPage={catalogApi.movieRailPage}
            />
            <MediaRail
              title="Séries populares"
              items={series.results}
              initialPage={series}
              loadPage={catalogApi.popularSeriesPage}
            />
            {!movies.results.length &&
              !series.results.length &&
              !movies.hasMore &&
              !series.hasMore && (
                <p className="py-8 text-zinc-400">
                  Nenhum resultado encontrado.
                </p>
              )}
          </>
        )}
      </section>
    </main>
  );
}
