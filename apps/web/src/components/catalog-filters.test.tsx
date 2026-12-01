// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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

describe("busca simplificada", () => {
  it("abre a busca pela lupa sem filtros nem seletor de tipo", async () => {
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
    const search = vi.spyOn(catalogApi, "smartSearch").mockResolvedValue([]);
    mount();
    await screen.findByText("Nenhum resultado encontrado.");
    expect(screen.queryByLabelText("Buscar título")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Abrir busca" }));
    expect(screen.queryByLabelText("Ano")).toBeNull();
    expect(screen.queryByLabelText("Tipo de conteúdo")).toBeNull();
    expect(screen.queryByLabelText("Nota mínima TMDB")).toBeNull();
    fireEvent.change(screen.getByLabelText("Buscar título"), {
      target: { value: "Batman" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    await screen.findByText("Nenhum resultado encontrado.");
    expect(search).toHaveBeenCalledWith("Batman");
    fireEvent.click(screen.getByRole("button", { name: "Fechar busca" }));
    expect(screen.queryByLabelText("Buscar título")).toBeNull();
  });
});
