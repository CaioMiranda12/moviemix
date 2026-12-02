// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { PlaylistsPage } from "./PlaylistsPage";

const list = vi.hoisted(() => vi.fn());
const create = vi.hoisted(() => vi.fn());
const rename = vi.hoisted(() => vi.fn());
const remove = vi.hoisted(() => vi.fn());

vi.mock("../lib/playlists-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../lib/playlists-api")>()),
  playlistsApi: { list, create, rename, remove },
}));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
  list.mockReset();
  create.mockReset();
  rename.mockReset();
  remove.mockReset();
});

function renderPage() {
  render(
    <MemoryRouter>
      <PlaylistsPage />
    </MemoryRouter>,
  );
}

describe("PlaylistsPage", () => {
  it("cria uma lista pelo modal e atualiza os cards", async () => {
    list.mockResolvedValue([]);
    create.mockResolvedValue({
      id: "new-list",
      name: "Minha coleção",
      description: null,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-01T10:00:00.000Z",
      visibility: "PRIVATE",
      color: "emerald",
    });
    renderPage();
    await screen.findByText(/Você ainda não criou nenhuma lista/);
    expect(screen.queryByRole("textbox")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "+ Criar lista" }));
    const dialog = screen.getByRole("dialog", { name: "Criar lista" });
    fireEvent.change(within(dialog).getByRole("textbox"), {
      target: { value: "  Minha coleção  " },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Criar lista" }),
    );
    await screen.findByRole("heading", { name: "Minha coleção" });
    expect(create).toHaveBeenCalledWith("Minha coleção");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each(["Fechar criação", "Cancelar"])(
    "fecha a criação pelo botão %s sem salvar o rascunho",
    async (label) => {
      list.mockResolvedValue([]);
      renderPage();
      await screen.findByText(/Você ainda não criou nenhuma lista/);
      const trigger = screen.getByRole("button", { name: "+ Criar lista" });
      fireEvent.click(trigger);
      const dialog = screen.getByRole("dialog", { name: "Criar lista" });
      fireEvent.change(within(dialog).getByRole("textbox"), {
        target: { value: "Rascunho" },
      });
      fireEvent.click(within(dialog).getByRole("button", { name: label }));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(create).not.toHaveBeenCalled();
      fireEvent.click(trigger);
      expect((screen.getByRole("textbox") as HTMLInputElement).value).toBe("");
    },
  );

  it("mostra apenas o botão principal e abre um menu de configuração", async () => {
    list.mockResolvedValue([
      {
        id: "list-1",
        name: "Sci-fi",
        description: null,
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-02T10:00:00.000Z",
        visibility: "PRIVATE",
      },
    ]);

    renderPage();

    await screen.findByRole("link", { name: "Abrir lista →" });
    expect(screen.queryByRole("button", { name: "Editar lista" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Excluir lista" })).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: /Abrir opções da lista Sci-fi/i }),
    );

    expect(screen.getByRole("button", { name: "Editar lista" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Excluir lista" })).toBeTruthy();
  });

  it("permite renomear a lista a partir do menu", async () => {
    list.mockResolvedValue([
      {
        id: "list-1",
        name: "Sci-fi",
        description: null,
        createdAt: "2026-12-01T10:00:00.000Z",
        updatedAt: "2026-12-02T10:00:00.000Z",
        visibility: "PRIVATE",
      },
    ]);
    rename.mockResolvedValue({
      id: "list-1",
      name: "Clássicos da ficção",
      description: null,
      createdAt: "2026-12-01T10:00:00.000Z",
      updatedAt: "2026-12-03T10:00:00.000Z",
      visibility: "PRIVATE",
      color: "violet",
    });

    renderPage();

    await screen.findByText("Sci-fi");
    fireEvent.click(
      screen.getByRole("button", { name: /Abrir opções da lista Sci-fi/i }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Editar lista" }));

    const input = screen.getByRole("textbox", {
      name: "Renomear lista",
    }) as HTMLInputElement;

    fireEvent.change(input, { target: { value: "Clássicos da ficção" } });
    expect(
      (screen.getByRole("radio", { name: "Esmeralda" }) as HTMLInputElement)
        .checked,
    ).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "Violeta" }));
    fireEvent.click(
      screen.getByRole("button", { name: "Restaurar cor padrão" }),
    );
    expect(
      (screen.getByRole("radio", { name: "Esmeralda" }) as HTMLInputElement)
        .checked,
    ).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "Violeta" }));
    fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

    await waitFor(() =>
      expect(rename).toHaveBeenCalledWith(
        "list-1",
        "Clássicos da ficção",
        "violet",
      ),
    );
    expect(await screen.findByText("Clássicos da ficção")).toBeTruthy();
  });

  it.each(["Fechar edição", "Cancelar"])(
    "fecha pelo botão %s sem alterar o card ou salvar",
    async (closeLabel) => {
      list.mockResolvedValue([
        {
          id: "list-1",
          name: "Sci-fi",
          description: null,
          createdAt: "2026-12-01T10:00:00.000Z",
          updatedAt: "2026-12-02T10:00:00.000Z",
          visibility: "PRIVATE",
          color: "blue",
        },
      ]);
      renderPage();
      const card = (
        await screen.findByRole("heading", { name: "Sci-fi" })
      ).closest("article")!;
      const originalStyle = card.getAttribute("style");
      const openEditor = () => {
        fireEvent.click(
          screen.getByRole("button", { name: /Abrir opções da lista Sci-fi/i }),
        );
        fireEvent.click(screen.getByRole("button", { name: "Editar lista" }));
      };
      openEditor();
      const dialog = screen.getByRole("dialog", { name: "Editar lista" });
      fireEvent.change(within(dialog).getByRole("textbox"), {
        target: { value: "Novo nome" },
      });
      fireEvent.click(within(dialog).getByRole("radio", { name: "Rosa" }));
      expect(card.getAttribute("style")).toBe(originalStyle);
      expect(
        within(card).getByRole("heading", { name: "Sci-fi" }),
      ).toBeTruthy();
      fireEvent.click(within(dialog).getByRole("button", { name: closeLabel }));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(rename).not.toHaveBeenCalled();
      openEditor();
      const reopened = screen.getByRole("dialog", { name: "Editar lista" });
      expect(
        (within(reopened).getByRole("textbox") as HTMLInputElement).value,
      ).toBe("Sci-fi");
      expect(
        (
          within(reopened).getByRole("radio", {
            name: "Azul",
          }) as HTMLInputElement
        ).checked,
      ).toBe(true);
    },
  );
});
