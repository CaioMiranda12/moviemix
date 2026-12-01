// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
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

describe("acessibilidade e recuperação do catálogo", () => {
  it("oferece atalho para o conteúdo e navegação identificada", async () => {
    vi.spyOn(catalogApi, "popularSeriesPage").mockResolvedValue({
      results: [],
      page: 1,
      hasMore: false,
    });
    vi.spyOn(catalogApi, "movieRailPage").mockResolvedValue({
      results: [],
      page: 1,
      hasMore: false,
    });
    render(
      <MemoryRouter>
        <CatalogWithHeader />
      </MemoryRouter>,
    );
    const skip = screen.getByRole("link", { name: "Pular para o conteúdo" });
    expect(skip.getAttribute("href")).toBe("#catalog-content");
    expect(document.getElementById("catalog-content")).not.toBeNull();
    expect(
      screen.getByRole("navigation", { name: "Navegação da conta" }),
    ).toBeTruthy();
    await screen.findByText("Nenhum resultado encontrado.");
  });

  it("permite repetir a busca do catálogo após uma falha", async () => {
    vi.spyOn(catalogApi, "popularSeriesPage").mockResolvedValue({
      results: [],
      page: 1,
      hasMore: false,
    });
    const trending = vi
      .spyOn(catalogApi, "movieRailPage")
      .mockRejectedValueOnce(new Error("Indisponível"))
      .mockResolvedValueOnce({ results: [], page: 1, hasMore: false });
    render(
      <MemoryRouter>
        <CatalogWithHeader />
      </MemoryRouter>,
    );
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
    await waitFor(() => expect(trending).toHaveBeenCalledTimes(2));
    await screen.findByText("Nenhum resultado encontrado.");
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
