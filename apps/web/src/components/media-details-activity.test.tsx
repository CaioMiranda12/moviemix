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
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { MediaDetailsModal } from "./MediaDetailsModal";
import * as catalog from "../lib/catalog-api";
import { favoritesApi } from "../lib/favorites-api";
import { playlistsApi } from "../lib/playlists-api";
import { ratingsApi, type RatingItem } from "../lib/ratings-api";
import { watchStatusApi } from "../lib/watch-status-api";

const item = {
  id: 42,
  mediaType: "tv" as const,
  title: "Série teste",
  overview: "Sinopse teste",
  posterPath: null,
  releaseDate: "2020-01-01",
  updatedAt: "2026-12-01",
};

function renderModal() {
  // jsdom does not implement the native dialog top layer.
  const show = HTMLDialogElement.prototype.showModal;
  const close = HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
  const view = render(
    <MemoryRouter initialEntries={["/tv/42"]}>
      <Routes>
        <Route path="/:mediaType/:id" element={<MediaDetailsModal />} />
      </Routes>
    </MemoryRouter>,
  );
  return {
    unmount() {
      view.unmount();
      HTMLDialogElement.prototype.showModal = show;
      HTMLDialogElement.prototype.close = close;
    },
  };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("atividade no modal de detalhes", () => {
  it("salva, recupera e remove a avaliação e registra acompanhamento", async () => {
    vi.spyOn(catalog, "getCatalogDetails").mockResolvedValue({
      ...item,
      voteAverage: 8.4,
      backdropPath: null,
      genres: [],
    });
    vi.spyOn(favoritesApi, "list").mockResolvedValue([]);
    vi.spyOn(playlistsApi, "list").mockResolvedValue([]);
    let ratings: RatingItem[] = [];
    vi.spyOn(ratingsApi, "list").mockImplementation(async () => ratings);
    const save = vi.spyOn(ratingsApi, "set").mockImplementation(async () => {
      ratings = [{ ...item, score: 4 }];
    });
    const remove = vi
      .spyOn(ratingsApi, "remove")
      .mockImplementation(async () => {
        ratings = [];
      });
    vi.spyOn(watchStatusApi, "list").mockResolvedValue([]);
    const watch = vi.spyOn(watchStatusApi, "set").mockResolvedValue();

    const first = renderModal();
    try {
      const star = await screen.findByRole("button", {
        name: "Avaliar com 4 estrelas",
      });
      await waitFor(() =>
        expect((star as HTMLButtonElement).disabled).toBe(false),
      );
      fireEvent.click(star);
      await screen.findByText("4/5");
      expect(save).toHaveBeenCalledWith("tv", 42, 4);
      const status = screen.getByLabelText(
        "Meu acompanhamento",
      ) as HTMLSelectElement;
      await waitFor(() => expect(status.disabled).toBe(false));
      fireEvent.change(status, { target: { value: "WATCHED" } });
      await waitFor(() =>
        expect(watch).toHaveBeenCalledWith("tv", 42, "WATCHED"),
      );
      await waitFor(() => expect(status.value).toBe("WATCHED"));
    } finally {
      first.unmount();
    }

    const second = renderModal();
    try {
      await screen.findByText("4/5");
      fireEvent.click(
        screen.getByRole("button", { name: "Remover avaliação" }),
      );
      const dialog = screen.getByRole("dialog", { name: "Detalhes do título" });
      const confirmation = within(dialog).getByRole("alertdialog");
      expect(remove).not.toHaveBeenCalled();
      fireEvent.click(
        within(confirmation).getByRole("button", { name: "Remover avaliação" }),
      );
      await screen.findByText("Sem avaliação");
      expect(remove).toHaveBeenCalledWith("tv", 42);
    } finally {
      second.unmount();
    }
  });
});
