// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DesktopSidebar } from "./DesktopSidebar";
import { AppHeader } from "./AppHeader";

afterEach(() => {
  cleanup();
  localStorage.removeItem("moviemix:sidebar");
});

function sidebar(pathname = "/watching", search = "?status=WATCHED") {
  return render(
    <MemoryRouter>
      <DesktopSidebar pathname={pathname} search={search} />
    </MemoryRouter>,
  );
}

describe("navegação lateral", () => {
  it("distingue os filtros de acompanhamento pela URL", () => {
    sidebar();
    const nav = screen.getByRole("navigation", { name: "Navegação lateral" });
    expect(
      within(nav)
        .getByRole("link", { name: "Já assisti" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      within(nav)
        .getByRole("link", { name: "Quero assistir" })
        .getAttribute("aria-current"),
    ).toBeNull();
    expect(
      within(nav)
        .getByRole("link", { name: "Estou assistindo" })
        .getAttribute("href"),
    ).toBe("/watching?status=WATCHING");
  });
  it("destaca listas nos detalhes e não confunde perfil com estatísticas", () => {
    const view = sidebar("/lists/123", "");
    expect(
      screen
        .getByRole("link", { name: "Minhas listas" })
        .getAttribute("aria-current"),
    ).toBe("page");
    view.rerender(
      <MemoryRouter>
        <DesktopSidebar pathname="/profile/statistics" search="" />
      </MemoryRouter>,
    );
    expect(
      screen
        .getByRole("link", { name: "Estatísticas" })
        .getAttribute("aria-current"),
    ).toBe("page");
    expect(
      screen
        .getByRole("link", { name: "Meu perfil" })
        .getAttribute("aria-current"),
    ).toBeNull();
  });
  it("persiste a preferência e recupera ao montar novamente", () => {
    localStorage.setItem("moviemix:sidebar", "expanded");
    const view = sidebar();
    fireEvent.click(
      screen.getByRole("button", { name: "Expandir ou recolher navegação" }),
    );
    expect(localStorage.getItem("moviemix:sidebar")).toBe("compact");
    view.unmount();
    sidebar();
    expect(screen.getByRole("complementary").getAttribute("data-mode")).toBe(
      "compact",
    );
  });
  it("abre e focaliza a busca pelo teclado", () => {
    render(
      <MemoryRouter>
        <AppHeader
          email="teste@example.com"
          pathname="/lists"
          search=""
          onLogout={async () => {}}
          loggingOut={false}
          logoutError=""
        />
      </MemoryRouter>,
    );
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });
    expect(document.activeElement).toBe(screen.getByLabelText("Buscar título"));
    fireEvent.keyDown(screen.getByLabelText("Buscar título"), {
      key: "Escape",
    });
    expect(screen.queryByLabelText("Buscar título")).toBeNull();
  });
});
