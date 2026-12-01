import { afterEach, describe, expect, it, vi } from "vitest";
import { catalogApi } from "./catalog-api";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("requisições simultâneas ao catálogo", () => {
  it("compartilha buscas idênticas enquanto estão pendentes", async () => {
    let resolveFetch!: (response: Response) => void;
    const fetchMock = vi.fn(
      () =>
        new Promise<Response>((resolve) => {
          resolveFetch = resolve;
        }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const first = catalogApi.search("matrix", "movie");
    const second = catalogApi.search("matrix", "movie");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    resolveFetch(
      new Response(JSON.stringify({ results: [] }), { status: 200 }),
    );
    await expect(Promise.all([first, second])).resolves.toEqual([[], []]);

    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ results: [] }), { status: 200 }),
    );
    await expect(catalogApi.search("matrix", "movie")).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("não compartilha consultas de tipos diferentes", async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(JSON.stringify({ results: [] }), { status: 200 }),
    );
    vi.stubGlobal("fetch", fetchMock);
    await Promise.all([
      catalogApi.search("matrix", "movie"),
      catalogApi.search("matrix", "tv"),
    ]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("permite nova tentativa após erro", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ results: [] }), { status: 200 }),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(catalogApi.trending()).rejects.toThrow("network");
    await expect(catalogApi.trending()).resolves.toEqual([]);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});

describe("paginação do catálogo inicial", () => {
  it("keeps weekly trending first and continues with the first popular movie page", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ results: [] })))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ results: [], page: 1, hasMore: true })),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ results: [], page: 2, hasMore: false })),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(catalogApi.movieRailPage(1)).resolves.toEqual({
      results: [],
      page: 1,
      hasMore: true,
    });
    await expect(catalogApi.movieRailPage(2)).resolves.toEqual({
      results: [],
      page: 2,
      hasMore: true,
    });
    await expect(catalogApi.movieRailPage(3)).resolves.toEqual({
      results: [],
      page: 3,
      hasMore: false,
    });
    expect(fetchMock.mock.calls.map((call) => call[0])).toEqual([
      "/api/catalog/trending",
      "/api/catalog/filter-page?type=movie&page=1",
      "/api/catalog/filter-page?type=movie&page=2",
    ]);
  });
  it("passes the series page directly to the API", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(
        new Response(JSON.stringify({ results: [], page: 2, hasMore: false })),
      );
    vi.stubGlobal("fetch", fetchMock);
    await expect(catalogApi.popularSeriesPage(2)).resolves.toEqual({
      results: [],
      page: 2,
      hasMore: false,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/catalog/filter-page?type=tv&page=2",
      expect.anything(),
    );
  });
});
