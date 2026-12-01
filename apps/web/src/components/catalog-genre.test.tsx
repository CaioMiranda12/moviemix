// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { CatalogPage } from "./CatalogPage";
import { catalogApi } from "../lib/catalog-api";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function mount() {
  render(
    <MemoryRouter>
      <CatalogPage
        email="teste@example.com"
        onLogout={vi.fn()}
        loggingOut={false}
        logoutError=""
      />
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
    vi.spyOn(catalogApi, "trending").mockResolvedValue([item]);
    vi.spyOn(catalogApi, "popularSeries").mockResolvedValue([
      { ...item, title: "Série exemplo", mediaType: "tv" },
    ]);
    mount();
    expect(
      await screen.findByRole("heading", { name: "Filmes em alta" }),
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
