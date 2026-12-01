import type { FastifyInstance } from "fastify";
import {
  TmdbUnavailableError,
  TmdbNotFoundError,
  type GetCatalogDetails,
  type GetTrendingMovies,
  type SearchCatalog,
  type CatalogSearchResult,
  type CatalogMediaType,
  type DiscoverByGenre,
  type FilterCatalog,
  type CatalogFilters,
  type FilterCatalogPage,
} from "./tmdb.client.js";

export function registerCatalogRoutes(
  app: FastifyInstance,
  getTrendingMovies?: GetTrendingMovies,
  searchCatalog?: SearchCatalog,
  getCatalogDetails?: GetCatalogDetails,
  discoverByGenre?: DiscoverByGenre,
  filterCatalog?: FilterCatalog,
  filterCatalogPage?: FilterCatalogPage,
): void {
  app.get("/catalog/trending", async (request, reply) => {
    if (!getTrendingMovies) {
      return reply.code(503).send({ error: "TMDB not configured" });
    }

    try {
      return { results: await getTrendingMovies() };
    } catch (error) {
      if (!(error instanceof TmdbUnavailableError)) {
        request.log.error({ err: error }, "Unexpected catalog error");
      }
      return reply.code(502).send({ error: "Catalog provider unavailable" });
    }
  });

  app.get<{ Querystring: { q?: string; type?: string } }>(
    "/catalog/search",
    async (request, reply) => {
      const { q, type = "movie" } = request.query;
      const query = q?.trim();
      if (
        !query ||
        query.length < 2 ||
        query.length > 100 ||
        !["movie", "tv", "all"].includes(type)
      ) {
        return reply.code(400).send({ error: "Invalid search parameters" });
      }
      if (!searchCatalog) {
        return reply.code(503).send({ error: "TMDB not configured" });
      }
      try {
        if (type === "all") {
          const [movies, series] = await Promise.all([
            searchCatalog(query, "movie"),
            searchCatalog(query, "tv"),
          ]);
          const today = new Date().toISOString().slice(0, 10);
          const normalize = (value: string) =>
            value
              .normalize("NFD")
              .replace(/\p{M}/gu, "")
              .toLowerCase()
              .replace(/[^\p{L}\p{N}]+/gu, " ")
              .trim()
              .replace(/\s+/g, " ");
          const normalizedQuery = normalize(query);
          const relevance = (item: CatalogSearchResult) => {
            const titles = [item.title, item.originalTitle ?? ""].map(
              normalize,
            );
            if (!normalizedQuery) return 0;
            if (titles.includes(normalizedQuery)) return 2;
            if (titles.some((title) => title.startsWith(normalizedQuery + " ")))
              return 1;
            return 0;
          };
          // Logarithmic signals keep blockbuster popularity and vote counts
          // from overwhelming the title match, while demoting obscure matches.
          const score = (item: CatalogSearchResult) =>
            (relevance(item) === 2 ? 30 : relevance(item) === 1 ? 20 : 0) +
            12 * Math.log10(1 + Math.max(0, item.popularity ?? 0)) +
            8 * Math.log10(1 + Math.max(0, item.voteCount ?? 0));
          const seen = new Set<string>();
          const results = [...movies, ...series]
            .filter(
              (item) =>
                relevance(item) === 2 ||
                (item.voteCount ?? -1) >=
                  (item.mediaType === "movie" ? 1000 : 500) ||
                (item.voteCount === 0 &&
                  /^\d{4}-\d{2}-\d{2}$/.test(item.releaseDate) &&
                  item.releaseDate > today),
            )
            .sort(
              (a, b) =>
                score(b) - score(a) ||
                relevance(b) - relevance(a) ||
                (b.popularity ?? 0) - (a.popularity ?? 0),
            )
            .filter((item) => {
              const key = `${item.mediaType}-${item.id}`;
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            });
          return { results };
        }
        return {
          results: await searchCatalog(query, type as CatalogMediaType),
        };
      } catch (error) {
        if (!(error instanceof TmdbUnavailableError)) {
          request.log.error({ err: error }, "Unexpected catalog search error");
        }
        return reply.code(502).send({ error: "Catalog provider unavailable" });
      }
    },
  );

  app.get<{ Querystring: { type?: string; genre?: string } }>(
    "/catalog/discover",
    async (request, reply) => {
      const { type = "movie", genre } = request.query;
      const allowed =
        type === "movie"
          ? [
              28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749,
              878, 10770, 53, 10752, 37,
            ]
          : [
              10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10763, 10764,
              10765, 10766, 10767, 10768, 37,
            ];
      const genreId = Number(genre);
      if (!genre || !/^\d+$/.test(genre) || !allowed.includes(genreId)) {
        return reply.code(400).send({ error: "Invalid discover parameters" });
      }
      if (!discoverByGenre)
        return reply.code(503).send({ error: "TMDB not configured" });
      try {
        return {
          results: await discoverByGenre(type as CatalogMediaType, genreId),
        };
      } catch (error) {
        if (!(error instanceof TmdbUnavailableError))
          request.log.error(
            { err: error },
            "Unexpected catalog discover error",
          );
        return reply.code(502).send({ error: "Catalog provider unavailable" });
      }
    },
  );

  app.get<{
    Querystring: {
      type?: string;
      q?: string;
      genre?: string;
      year?: string;
      minRating?: string;
    };
  }>("/catalog/filter", async (request, reply) => {
    const { type = "movie", q, genre, year, minRating } = request.query;
    const query = q?.trim();
    const genreId = genre === undefined ? undefined : Number(genre);
    const yearNumber = year === undefined ? undefined : Number(year);
    const rating = minRating === undefined ? undefined : Number(minRating);
    const allowed =
      type === "movie"
        ? [
            28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749,
            878, 10770, 53, 10752, 37,
          ]
        : [
            10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10763, 10764, 10765,
            10766, 10767, 10768, 37,
          ];
    if (
      !["movie", "tv"].includes(type) ||
      (q !== undefined && (!query || query.length < 2 || query.length > 100)) ||
      (genre !== undefined &&
        (!/^\d+$/.test(genre) || !allowed.includes(genreId!))) ||
      (year !== undefined &&
        (!/^\d{4}$/.test(year) || yearNumber! < 1870 || yearNumber! > 2100)) ||
      (minRating !== undefined &&
        (!/^(?:10(?:\.0)?|[0-9](?:\.[0-9])?)$/.test(minRating) ||
          !Number.isFinite(rating)))
    )
      return reply.code(400).send({ error: "Invalid filter parameters" });
    if (!filterCatalog)
      return reply.code(503).send({ error: "TMDB not configured" });
    const filters: CatalogFilters = {
      type: type as CatalogMediaType,
      query,
      genre: genreId,
      year: yearNumber,
      minRating: rating,
    };
    try {
      return { results: await filterCatalog(filters) };
    } catch (error) {
      if (!(error instanceof TmdbUnavailableError))
        request.log.error({ err: error }, "Unexpected catalog filter error");
      return reply.code(502).send({ error: "Catalog provider unavailable" });
    }
  });

  app.get<{
    Querystring: {
      type?: string;
      q?: string;
      genre?: string;
      year?: string;
      minRating?: string;
      page?: string;
    };
  }>("/catalog/filter-page", async (request, reply) => {
    const {
      type = "movie",
      q,
      genre,
      year,
      minRating,
      page = "1",
    } = request.query;
    const query = q?.trim();
    const genreId = genre === undefined ? undefined : Number(genre);
    const yearNumber = year === undefined ? undefined : Number(year);
    const rating = minRating === undefined ? undefined : Number(minRating);
    const allowed =
      type === "movie"
        ? [
            28, 12, 16, 35, 80, 99, 18, 10751, 14, 36, 27, 10402, 9648, 10749,
            878, 10770, 53, 10752, 37,
          ]
        : [
            10759, 16, 35, 80, 99, 18, 10751, 10762, 9648, 10763, 10764, 10765,
            10766, 10767, 10768, 37,
          ];
    if (
      !["movie", "tv"].includes(type) ||
      !/^[1-9]\d*$/.test(page) ||
      Number(page) > 500 ||
      (q !== undefined && (!query || query.length < 2 || query.length > 100)) ||
      (genre !== undefined &&
        (!/^\d+$/.test(genre) || !allowed.includes(genreId!))) ||
      (year !== undefined &&
        (!/^\d{4}$/.test(year) || yearNumber! < 1870 || yearNumber! > 2100)) ||
      (minRating !== undefined &&
        (!/^(?:10(?:\.0)?|[0-9](?:\.[0-9])?)$/.test(minRating) ||
          !Number.isFinite(rating)))
    )
      return reply.code(400).send({ error: "Invalid filter parameters" });
    if (!filterCatalogPage)
      return reply.code(503).send({ error: "TMDB not configured" });
    try {
      return await filterCatalogPage(
        {
          type: type as CatalogMediaType,
          query,
          genre: genreId,
          year: yearNumber,
          minRating: rating,
        },
        Number(page),
      );
    } catch (error) {
      if (!(error instanceof TmdbUnavailableError))
        request.log.error(
          { err: error },
          "Unexpected catalog pagination error",
        );
      return reply.code(502).send({ error: "Catalog provider unavailable" });
    }
  });

  app.get<{ Params: { mediaType: string; id: string } }>(
    "/catalog/:mediaType/:id",
    async (request, reply) => {
      const { mediaType, id: rawId } = request.params;
      const id = Number(rawId);
      if (
        !["movie", "tv"].includes(mediaType) ||
        !/^[1-9]\d*$/.test(rawId) ||
        !Number.isSafeInteger(id)
      ) {
        return reply.code(400).send({ error: "Invalid catalog parameters" });
      }
      if (!getCatalogDetails) {
        return reply.code(503).send({ error: "TMDB not configured" });
      }
      try {
        return {
          result: await getCatalogDetails(mediaType as CatalogMediaType, id),
        };
      } catch (error) {
        if (error instanceof TmdbNotFoundError) {
          return reply.code(404).send({ error: "Catalog title not found" });
        }
        if (!(error instanceof TmdbUnavailableError)) {
          request.log.error({ err: error }, "Unexpected catalog details error");
        }
        return reply.code(502).send({ error: "Catalog provider unavailable" });
      }
    },
  );
}
