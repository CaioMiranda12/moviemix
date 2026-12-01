// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
    vi.spyOn(catalogApi, "trending").mockResolvedValue([]);
    vi.spyOn(catalogApi, "popularSeries").mockResolvedValue([]);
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
