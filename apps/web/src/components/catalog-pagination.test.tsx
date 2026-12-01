// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { AppHeader } from "./AppHeader";
import { CatalogPage } from "./CatalogPage";
import { catalogApi } from "../lib/catalog-api";

function CatalogWithHeader() {
  const location = useLocation();
  return (
    <>
      <AppHeader
        email="teste@example.com"
        pathname={location.pathname}
        search={location.search}
        onLogout={vi.fn()}
        loggingOut={false}
        logoutError=""
      />
      <CatalogPage />
    </>
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function mount() {
  render(
    <MemoryRouter>
      <CatalogWithHeader />
    </MemoryRouter>,
  );
}

describe("resultados da busca unificada", () => {
  it("permite repetir uma busca que falhou e mantém a ordem recebida", async () => {
    const item = {
      id: 1,
      title: "Filme exemplo",
      overview: "",
      posterPath: null,
      releaseDate: "2020-01-01",
      voteAverage: 8,
    };
    vi.spyOn(catalogApi, "movieRailPage").mockResolvedValue({
      results: [],
      page: 1,
      hasMore: false,
    });
    vi.spyOn(catalogApi, "popularSeriesPage").mockResolvedValue({
      results: [],
      page: 1,
      hasMore: false,
    });
    vi.spyOn(catalogApi, "smartSearch")
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce([
        { ...item, title: "Série exemplo", mediaType: "tv" },
        item,
      ]);
    mount();
    await screen.findByText("Nenhum resultado encontrado.");
    fireEvent.click(screen.getByRole("button", { name: "Abrir busca" }));
    fireEvent.change(screen.getByLabelText("Buscar título"), {
      target: { value: "exemplo" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await screen.findByRole("link", { name: "Ver detalhes de Filme exemplo" });
    expect(
      screen
        .getAllByRole("link", { name: /Ver detalhes de/ })
        .map((link) => link.getAttribute("href")),
    ).toEqual(["/tv/1", "/movie/1"]);
  });
});

describe("paginação horizontal", () => {
  const movie = (id: number) => ({
    id,
    title: `Filme ${id}`,
    overview: "",
    posterPath: null,
    releaseDate: "2020-01-01",
    voteAverage: 8,
  });
  function setRailGeometry(section: HTMLElement) {
    const rail = section.querySelector<HTMLDivElement>(".cinema-rail")!;
    Object.defineProperties(rail, {
      clientWidth: { configurable: true, value: 400 },
      scrollWidth: {
        configurable: true,
        get: () => (rail.children.length > 2 ? 1600 : 1000),
      },
    });
    rail.scrollLeft = 0;
    return rail;
  }
  it("adds the next page once, deduplicates cards and preserves independent rails", async () => {
    const trending = vi
      .spyOn(catalogApi, "movieRailPage")
      .mockResolvedValueOnce({
        results: [movie(1), movie(2)],
        page: 1,
        hasMore: true,
      })
      .mockResolvedValueOnce({
        results: [movie(2), movie(3)],
        page: 2,
        hasMore: false,
      });
    const series = vi.spyOn(catalogApi, "popularSeriesPage").mockResolvedValue({
      results: [{ ...movie(9), title: "Série 9", mediaType: "tv" }],
      page: 1,
      hasMore: true,
    });
    mount();
    const section = await screen.findByRole("region", {
      name: "Filmes em alta e populares",
    });
    const rail = setRailGeometry(section);
    expect(
      (
        within(section).getByRole("button", {
          name: "Anterior: Filmes em alta e populares",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    rail.scrollLeft = 550;
    fireEvent.scroll(rail);
    rail.scrollLeft = 600;
    fireEvent.scroll(rail);
    await within(section).findByRole("link", {
      name: "Ver detalhes de Filme 3",
    });
    expect(
      within(section).getAllByRole("link", { name: /Ver detalhes de/ }),
    ).toHaveLength(3);
    expect(trending.mock.calls).toEqual([[1], [2]]);
    expect(series.mock.calls).toEqual([[1]]);
    expect(rail.scrollLeft).toBe(600);
    rail.scrollLeft = 1200;
    fireEvent.scroll(rail);
    expect(
      (
        within(section).getByRole("button", {
          name: "Próximo: Filmes em alta e populares",
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
    expect(trending).toHaveBeenCalledTimes(2);
  });
  it("keeps existing cards and retries the same page on failure", async () => {
    const trending = vi
      .spyOn(catalogApi, "movieRailPage")
      .mockResolvedValueOnce({
        results: [movie(1), movie(2)],
        page: 1,
        hasMore: true,
      })
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce({ results: [movie(3)], page: 2, hasMore: false });
    vi.spyOn(catalogApi, "popularSeriesPage").mockResolvedValue({
      results: [],
      page: 1,
      hasMore: false,
    });
    mount();
    const section = await screen.findByRole("region", {
      name: "Filmes em alta e populares",
    });
    const rail = setRailGeometry(section);
    rail.scrollLeft = 600;
    fireEvent.scroll(rail);
    await within(section).findByRole("alert");
    expect(
      within(section).getByRole("link", { name: "Ver detalhes de Filme 1" }),
    ).toBeTruthy();
    fireEvent.click(
      within(section).getByRole("button", { name: "Tentar novamente" }),
    );
    await within(section).findByRole("link", {
      name: "Ver detalhes de Filme 3",
    });
    await waitFor(() => expect(trending.mock.calls).toEqual([[1], [2], [2]]));
  });
  it("skips a page containing only already visible movies when the next arrow is pressed", async () => {
    const movies = vi
      .spyOn(catalogApi, "movieRailPage")
      .mockResolvedValueOnce({
        results: [movie(1), movie(2)],
        page: 1,
        hasMore: true,
      })
      .mockResolvedValueOnce({
        results: [movie(1), movie(2)],
        page: 2,
        hasMore: true,
      })
      .mockResolvedValueOnce({ results: [movie(3)], page: 3, hasMore: false });
    vi.spyOn(catalogApi, "popularSeriesPage").mockResolvedValue({
      results: [],
      page: 1,
      hasMore: false,
    });
    mount();
    const section = await screen.findByRole("region", {
      name: "Filmes em alta e populares",
    });
    const rail = setRailGeometry(section);
    rail.scrollLeft = 600;
    Object.defineProperty(rail, "scrollBy", {
      configurable: true,
      value: vi.fn(),
    });
    fireEvent.click(
      within(section).getByRole("button", {
        name: "Próximo: Filmes em alta e populares",
      }),
    );
    await within(section).findByRole("link", {
      name: "Ver detalhes de Filme 3",
    });
    expect(movies.mock.calls).toEqual([[1], [2], [3]]);
    expect(
      within(section).getAllByRole("link", { name: /Ver detalhes de/ }),
    ).toHaveLength(3);
  });
});
