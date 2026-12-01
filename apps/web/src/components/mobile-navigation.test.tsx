// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { MobileNavigation } from "./MobileNavigation";

afterEach(cleanup);

describe("MobileNavigation", () => {
  it("oferece três destinos e a ação de criação", () => {
    render(
      <MemoryRouter initialEntries={["/lists/123"]}>
        <MobileNavigation />
      </MemoryRouter>,
    );
    const nav = screen.getByRole("navigation", {
      name: "Navegação principal mobile",
    });
    expect(
      within(nav)
        .getAllByRole("link")
        .map((link) => link.getAttribute("aria-label")),
    ).toEqual(["Início", "Listas", "Perfil"]);
    expect(
      within(nav).getByRole("button", { name: "Abrir menu de criação" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Listas" }).getAttribute("aria-current"),
    ).toBe("page");
  });
  it("destaca Perfil nas páginas de atividade", () => {
    render(
      <MemoryRouter initialEntries={["/ratings"]}>
        <MobileNavigation />
      </MemoryRouter>,
    );
    expect(screen.getByRole("link", { name: "Perfil" }).className).toContain(
      "text-emerald-400",
    );
  });
});
