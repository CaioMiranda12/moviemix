import { afterAll, describe, expect, it, vi } from "vitest";
import { buildApp } from "../src/app.js";
import {
  makeSearchCatalog,
  TmdbUnavailableError,
} from "../src/modules/catalog/tmdb.client.js";

const result = {
  id: 42,
  mediaType: "movie" as const,
  title: "Exemplo",
  overview: "Sinopse",
  posterPath: null,
  releaseDate: "2026-01-01",
  voteAverage: 8,
};

const app = buildApp({ searchCatalog: async () => [result] });
const unconfigured = buildApp();
const unavailable = buildApp({
  searchCatalog: async () => {
    throw new TmdbUnavailableError();
  },
});

afterAll(async () => {
  await Promise.all([app.close(), unconfigured.close(), unavailable.close()]);
});

describe("GET /catalog/search", () => {
  it("returns search results", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/catalog/search?q=matrix&type=movie",
    });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ results: [result] });
  });

  it.each(["", "?q=a", "?q=ok&type=person", `?q=${"a".repeat(101)}`])(
    "rejects invalid query %s",
    async (params) => {
      const response = await app.inject({
        method: "GET",
        url: `/catalog/search${params}`,
      });
      expect(response.statusCode).toBe(400);
    },
  );

  it("returns 503 when TMDB is not configured", async () => {
    const response = await unconfigured.inject({
      method: "GET",
      url: "/catalog/search?q=matrix",
    });
    expect(response.statusCode).toBe(503);
  });

  it("returns 502 when TMDB is unavailable", async () => {
    const response = await unavailable.inject({
      method: "GET",
      url: "/catalog/search?q=matrix",
    });
    expect(response.statusCode).toBe(502);
  });
});

describe("TMDB search client", () => {
  it("encodes movie search and sends token", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 42,
              title: "Exemplo",
              overview: "Sinopse",
              poster_path: null,
              release_date: "2026-01-01",
              vote_average: 8,
            },
          ],
        }),
        { status: 200 },
      ),
    );
    expect(
      await makeSearchCatalog("test-token", fetcher)("ação & drama", "movie"),
    ).toEqual([result]);
    const url = new URL(fetcher.mock.calls[0]![0] as string);
    expect(url.pathname).toBe("/3/search/movie");
    expect(url.searchParams.get("query")).toBe("ação & drama");
    expect(url.searchParams.get("language")).toBe("pt-BR");
    expect(fetcher.mock.calls[0]![1]?.headers).toEqual(
      expect.objectContaining({ Authorization: "Bearer test-token" }),
    );
  });

  it("normalizes TV title and first air date", async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(
      new Response(
        JSON.stringify({
          results: [
            {
              id: 5,
              name: "Série exemplo",
              original_name: "Example series",
              overview: "Sinopse",
              poster_path: "/tv.jpg",
              first_air_date: "2025-02-03",
              vote_average: 7,
            },
          ],
        }),
        { status: 200 },
      ),
    );
    const results = await makeSearchCatalog("test-token", fetcher)(
      "série",
      "tv",
    );
    expect(results[0]).toEqual({
      id: 5,
      mediaType: "tv",
      title: "Série exemplo",
      originalTitle: "Example series",
      overview: "Sinopse",
      posterPath: "/tv.jpg",
      releaseDate: "2025-02-03",
      voteAverage: 7,
    });
  });

  it("converts provider failures into unavailable error", async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValue(new Response("error", { status: 500 }));
    await expect(
      makeSearchCatalog("test-token", fetcher)("matrix", "movie"),
    ).rejects.toBeInstanceOf(TmdbUnavailableError);
  });
});

describe("busca unificada", () => {
  it("balances localized and original title relevance, popularity and votes", async () => {
    const unified = buildApp({
      searchCatalog: async (_, type) =>
        type === "movie"
          ? [
              {
                ...result,
                title: "Batman",
                originalTitle: "The Dark Knight",
                voteCount: 37527,
                popularity: 48,
              },
              {
                ...result,
                id: 2,
                title: "Dark Story",
                voteCount: 1000,
                popularity: 20,
              },
              {
                ...result,
                id: 3,
                title: "Another Dark",
                voteCount: 999,
                popularity: 100,
              },
              {
                ...result,
                id: 4,
                title: "Dark Future",
                voteCount: 0,
                releaseDate: "2999-01-01",
                popularity: 10,
              },
              {
                ...result,
                id: 5,
                title: "Dark Past",
                voteCount: 0,
                releaseDate: "2000-01-01",
                popularity: 200,
              },
              {
                ...result,
                id: 6,
                title: "Escuro",
                originalTitle: "Dark",
                voteCount: 12,
                popularity: 5,
              },
              { ...result, id: 7, title: "Dark Unknown", popularity: 200 },
            ]
          : [
              {
                ...result,
                id: 70523,
                mediaType: "tv",
                title: "Dárk",
                voteCount: 8037,
                popularity: 44,
              },
              {
                ...result,
                id: 8,
                mediaType: "tv",
                title: "Dark Matter",
                voteCount: 500,
                popularity: 30,
              },
              {
                ...result,
                id: 9,
                mediaType: "tv",
                title: "Dark Other",
                voteCount: 499,
                popularity: 100,
              },
              {
                ...result,
                id: 10,
                mediaType: "tv",
                title: "Dark",
                voteCount: 0,
                popularity: 1,
              },
            ],
    });
    try {
      const response = await unified.inject({
        method: "GET",
        url: "/catalog/search?q=%20DARK%20&type=all",
      });
      expect(response.statusCode).toBe(200);
      expect(
        response
          .json()
          .results.map(
            (item: { mediaType: string; id: number }) =>
              `${item.mediaType}-${item.id}`,
          ),
      ).toEqual([
        "tv-70523",
        "movie-2",
        "tv-8",
        "movie-42",
        "movie-6",
        "tv-10",
        "movie-4",
      ]);
    } finally {
      await unified.close();
    }
  });
});

describe("weighted search ranking", () => {
  it.each(["one punch", "ONE-PUNCH", "one punch man"])(
    "ranks the popular anime first for %s",
    async (query) => {
      const unified = buildApp({
        searchCatalog: async (_, type) =>
          type === "movie"
            ? [
                {
                  ...result,
                  id: 1,
                  title: "One Punch",
                  voteCount: 1,
                  popularity: 0.4675,
                },
                {
                  ...result,
                  id: 2,
                  title: "One Punch",
                  voteCount: 0,
                  popularity: 0.136,
                },
                {
                  ...result,
                  id: 3,
                  title: "One Punch",
                  voteCount: 0,
                  popularity: 0.0418,
                },
              ]
            : [
                {
                  ...result,
                  id: 4,
                  mediaType: "tv",
                  title: "One-Punch Man",
                  voteCount: 4317,
                  popularity: 41.1314,
                },
                {
                  ...result,
                  id: 5,
                  mediaType: "tv",
                  title: "Code Blue",
                  voteCount: 2,
                  popularity: 0.2644,
                },
              ],
      });
      try {
        const response = await unified.inject({
          method: "GET",
          url: `/catalog/search?q=${encodeURIComponent(query)}&type=all`,
        });
        expect(response.statusCode).toBe(200);
        const results = response.json().results;
        expect(results[0]).toMatchObject({ id: 4, mediaType: "tv" });
        expect(results.map((item: { id: number }) => item.id)).not.toContain(5);
        if (query !== "one punch man") {
          expect(results.map((item: { id: number }) => item.id)).toContain(1);
        }
      } finally {
        await unified.close();
      }
    },
  );
});
