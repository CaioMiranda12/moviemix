// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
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

describe("trilhos do catálogo", () => {
  it("separa filmes e séries e mantém os links de detalhes", async () => {
    const item = {
      id: 1,
      title: "Matrix",
      overview: "",
      posterPath: null,
      releaseDate: "1999-01-01",
      voteAverage: 8,
    };
    vi.spyOn(catalogApi, "movieRailPage").mockResolvedValue({
      results: [item],
      page: 1,
      hasMore: false,
    });
    vi.spyOn(catalogApi, "popularSeriesPage").mockResolvedValue({
      results: [{ ...item, title: "Série exemplo", mediaType: "tv" }],
      page: 1,
      hasMore: false,
    });
    mount();
    expect(
      await screen.findByRole("heading", {
        name: "Filmes em alta e populares",
      }),
    ).toBeTruthy();
    expect(
      screen.getByRole("heading", { name: "Séries populares" }),
    ).toBeTruthy();
    expect(
      screen
        .getByRole("link", { name: "Ver detalhes de Matrix" })
        .getAttribute("href"),
    ).toBe("/movie/1");
    expect(
      screen
        .getByRole("link", { name: "Ver detalhes de Série exemplo" })
        .getAttribute("href"),
    ).toBe("/tv/1");
  });
});
