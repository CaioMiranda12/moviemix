// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import App from "../App";
import { authApi } from "../lib/auth-api";
import { catalogApi } from "../lib/catalog-api";
import { playlistsApi } from "../lib/playlists-api";

vi.mock("./MediaDetailsModal", () => ({
  MediaDetailsModal: () => <div>Modal de teste</div>,
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

function mockSession() {
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  vi.spyOn(authApi, "me").mockResolvedValue({
    user: { id: "1", email: "teste@example.com" },
  });
  vi.spyOn(playlistsApi, "list").mockResolvedValue([]);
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
}

describe("navegação unificada", () => {
  it("abre listas pelo menu mobile e pesquisa a partir dessa página", async () => {
    mockSession();
    const search = vi.spyOn(catalogApi, "smartSearch").mockResolvedValue([
      {
        id: 70523,
        mediaType: "tv",
        title: "Dark",
        overview: "",
        posterPath: null,
        releaseDate: "2017-12-01",
        voteAverage: 8.4,
      },
    ]);
    render(<App />);
    const lists = await screen.findByRole("link", {
      name: "Listas",
    });
    fireEvent.click(lists);
    expect(window.location.pathname).toBe("/lists");
    expect(lists.getAttribute("aria-current")).toBe("page");
    expect(
      within(screen.getByRole("banner"))
        .getByRole("link", { name: "Favoritos" })
        .getAttribute("href"),
    ).toBe("/my-list");
    expect(screen.getAllByRole("banner")).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Abrir busca" }));
    fireEvent.change(screen.getByLabelText("Buscar título"), {
      target: { value: "Dark" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Buscar" }));
    await screen.findByRole("link", { name: "Ver detalhes de Dark" });
    expect(window.location.pathname).toBe("/");
    expect(new URLSearchParams(window.location.search).get("q")).toBe("Dark");
    expect(search).toHaveBeenCalledWith("Dark");
    fireEvent.click(screen.getByRole("button", { name: "Fechar busca" }));
    expect(window.location.search).toBe("");
    await screen.findByText("Nenhum resultado encontrado.");
  });

  it("executa a pesquisa ao carregar uma URL direta", async () => {
    mockSession();
    const search = vi.spyOn(catalogApi, "smartSearch").mockResolvedValue([]);
    window.history.replaceState(null, "", "/?q=one+punch");
    render(<App />);
    await screen.findByText("Nenhum resultado encontrado.");
    expect(search).toHaveBeenCalledWith("one punch");
    expect(
      (screen.getByLabelText("Buscar título") as HTMLInputElement).value,
    ).toBe("one punch");
  });
});

describe("rolagem entre páginas", () => {
  it("volta ao topo ao navegar e preserva o catálogo ao abrir e fechar o modal", async () => {
    mockSession();
    const trending = vi.mocked(catalogApi.movieRailPage);
    trending.mockResolvedValue({
      results: [
        {
          id: 123,
          title: "Filme teste",
          overview: "",
          posterPath: null,
          releaseDate: "2020-01-01",
          voteAverage: 8,
        },
      ],
      page: 1,
      hasMore: false,
    });
    render(<App />);
    await screen.findByRole("link", { name: "Ver detalhes de Filme teste" });
    const scroll = vi.mocked(window.scrollTo);
    scroll.mockClear();
    fireEvent.click(
      screen.getByRole("link", { name: "Ver detalhes de Filme teste" }),
    );
    await screen.findByText("Modal de teste");
    expect(scroll).not.toHaveBeenCalled();
    window.history.back();
    await waitFor(() =>
      expect(screen.queryByText("Modal de teste")).toBeNull(),
    );
    expect(scroll).not.toHaveBeenCalled();
    expect(trending).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("link", { name: "Listas" }));
    expect(scroll).toHaveBeenCalledWith({
      top: 0,
      left: 0,
      behavior: "instant",
    });
  });
});
