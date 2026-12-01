// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { ProfilePage } from "./ProfilePage";
import { WatchStatusPage } from "./WatchStatusPage";
import { profileApi } from "../lib/profile-api";
import { watchStatusApi } from "../lib/watch-status-api";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("Atividade no perfil", () => {
  it("mantém o perfil enxuto sem buscar estatísticas", () => {
    const stats = vi.spyOn(profileApi, "stats");
    const logout = vi.fn().mockResolvedValue(undefined);
    render(
      <MemoryRouter>
        <ProfilePage email="teste@example.com" onLogout={logout} />
      </MemoryRouter>,
    );
    expect(stats).not.toHaveBeenCalled();
    expect(screen.queryByText("Resumo da atividade")).toBeNull();
    expect(
      screen
        .getByRole("link", { name: "Minhas estatísticas" })
        .getAttribute("href"),
    ).toBe("/profile/statistics");
    expect(
      screen
        .getByRole("link", { name: "Minhas avaliações" })
        .getAttribute("href"),
    ).toBe("/ratings");
    expect(
      screen.getByRole("link", { name: "Minhas listas" }).getAttribute("href"),
    ).toBe("/lists");
    fireEvent.click(screen.getByRole("button", { name: "Sair da conta" }));
    expect(logout).toHaveBeenCalledOnce();
  });
  it("abre o acompanhamento com o status escolhido no perfil", async () => {
    vi.spyOn(profileApi, "stats").mockResolvedValue({
      favorites: 0,
      wantToWatch: 0,
      watching: 0,
      watched: 0,
      ratings: 0,
      averageRating: null,
    });
    vi.spyOn(watchStatusApi, "list").mockResolvedValue([]);
    render(
      <MemoryRouter initialEntries={["/profile"]}>
        <Routes>
          <Route
            path="/profile"
            element={<ProfilePage email="teste@example.com" />}
          />
          <Route path="/watching" element={<WatchStatusPage />} />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(screen.getByRole("link", { name: "Já assisti" }));
    await screen.findByText("Você ainda não acompanha nenhum título.");
    expect(
      screen
        .getByRole("button", { name: "Concluído" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    fireEvent.click(screen.getByRole("button", { name: "Todos" }));
    expect(
      screen
        .getByRole("button", { name: "Todos" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
  });
});
