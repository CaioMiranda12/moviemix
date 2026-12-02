import { useDeleteConfirmation } from "./useDeleteConfirmation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
  playlistsApi,
  playlistColors,
  type PlaylistColor,
  type Playlist,
} from "../lib/playlists-api";

type PlaylistTheme = {
  label: string;
  glow: string;
  border: string;
  softBorder: string;
  accent: string;
  accentSoft: string;
  start: string;
  middle: string;
  end: string;
};

const THEMES: Record<PlaylistColor, PlaylistTheme> = {
  emerald: {
    label: "Esmeralda",
    accent: "#6ee7b7",
    glow: "rgba(52, 211, 153, 0.22)",
    border: "rgba(52, 211, 153, 0.55)",
    softBorder: "rgba(52, 211, 153, 0.15)",
    accentSoft: "rgba(52, 211, 153, 0.12)",
    start: "rgba(22, 78, 54, 0.92)",
    middle: "rgba(20, 40, 32, 0.96)",
    end: "rgba(17, 24, 39, 0.98)",
  },
  violet: {
    label: "Violeta",
    accent: "#d8b4fe",
    glow: "rgba(192, 132, 252, 0.22)",
    border: "rgba(192, 132, 252, 0.55)",
    softBorder: "rgba(192, 132, 252, 0.15)",
    accentSoft: "rgba(192, 132, 252, 0.12)",
    start: "rgba(76, 29, 149, 0.92)",
    middle: "rgba(34, 24, 51, 0.96)",
    end: "rgba(17, 24, 39, 0.98)",
  },
  blue: {
    label: "Azul",
    accent: "#7dd3fc",
    glow: "rgba(56, 189, 248, 0.22)",
    border: "rgba(56, 189, 248, 0.55)",
    softBorder: "rgba(56, 189, 248, 0.15)",
    accentSoft: "rgba(56, 189, 248, 0.12)",
    start: "rgba(8, 47, 73, 0.92)",
    middle: "rgba(15, 23, 42, 0.96)",
    end: "rgba(17, 24, 39, 0.98)",
  },
  pink: {
    label: "Rosa",
    accent: "#f9a8d4",
    glow: "rgba(244, 114, 182, 0.22)",
    border: "rgba(244, 114, 182, 0.55)",
    softBorder: "rgba(244, 114, 182, 0.15)",
    accentSoft: "rgba(244, 114, 182, 0.12)",
    start: "rgba(80, 24, 52, 0.92)",
    middle: "rgba(42, 22, 37, 0.96)",
    end: "rgba(17, 24, 39, 0.98)",
  },
  amber: {
    label: "Âmbar",
    accent: "#fde68a",
    glow: "rgba(251, 191, 36, 0.22)",
    border: "rgba(251, 191, 36, 0.55)",
    softBorder: "rgba(251, 191, 36, 0.15)",
    accentSoft: "rgba(251, 191, 36, 0.12)",
    start: "rgba(78, 54, 16, 0.92)",
    middle: "rgba(42, 34, 20, 0.96)",
    end: "rgba(17, 24, 39, 0.98)",
  },
  teal: {
    label: "Turquesa",
    accent: "#5eead4",
    glow: "rgba(45, 212, 191, 0.22)",
    border: "rgba(45, 212, 191, 0.55)",
    softBorder: "rgba(45, 212, 191, 0.15)",
    accentSoft: "rgba(45, 212, 191, 0.12)",
    start: "rgba(19, 78, 74, 0.92)",
    middle: "rgba(17, 45, 43, 0.96)",
    end: "rgba(17, 24, 39, 0.98)",
  },
  red: {
    label: "Vermelho",
    accent: "#fca5a5",
    glow: "rgba(248, 113, 113, 0.22)",
    border: "rgba(248, 113, 113, 0.55)",
    softBorder: "rgba(248, 113, 113, 0.15)",
    accentSoft: "rgba(248, 113, 113, 0.12)",
    start: "rgba(91, 27, 27, 0.92)",
    middle: "rgba(45, 24, 24, 0.96)",
    end: "rgba(17, 24, 39, 0.98)",
  },
  neutral: {
    label: "Neutro",
    accent: "#d4d4d8",
    glow: "rgba(161, 161, 170, 0.22)",
    border: "rgba(161, 161, 170, 0.55)",
    softBorder: "rgba(161, 161, 170, 0.15)",
    accentSoft: "rgba(161, 161, 170, 0.12)",
    start: "rgba(55, 55, 63, 0.92)",
    middle: "rgba(32, 32, 38, 0.96)",
    end: "rgba(17, 24, 39, 0.98)",
  },
};

function formatDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

function fallbackDescription(playlist: Playlist) {
  return playlist.visibility === "PUBLIC"
    ? "Uma coleção pronta para compartilhar com outras pessoas."
    : "Sua curadoria pessoal para guardar filmes e séries com facilidade.";
}

export function PlaylistsPage() {
  const { confirmDelete, confirmationDialog } = useDeleteConfirmation();
  const [lists, setLists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const createInputRef = useRef<HTMLInputElement>(null);
  const createTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!creating) return;
    const dialog = createDialogRef.current;
    const trigger = createTriggerRef.current;
    if (!dialog) return;
    dialog.showModal();
    createInputRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      trigger?.focus();
    };
  }, [creating]);

  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editColor, setEditColor] = useState<PlaylistColor>("emerald");
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);
  const editTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [editError, setEditError] = useState("");

  useEffect(() => {
    if (!editing) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    editInputRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      editTriggerRef.current?.focus();
    };
  }, [editing]);

  function closeEditor() {
    if (busy) return;
    setEditing(null);
    setEditError("");
  }

  useEffect(() => {
    let active = true;
    playlistsApi
      .list()
      .then((items) => {
        if (active) {
          setLists(items);
          setError("");
        }
      })
      .catch((reason: unknown) => {
        if (active)
          setError(
            reason instanceof Error
              ? reason.message
              : "Erro ao carregar listas.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [retry]);

  useEffect(() => {
    if (!openMenuId) return;
    function handlePointerDown(event: MouseEvent) {
      if (
        menuRef.current &&
        event.target instanceof Node &&
        !menuRef.current.contains(event.target)
      ) {
        setOpenMenuId(null);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenuId(null);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenuId]);

  function closeCreator() {
    if (busy) return;
    setCreating(false);
    setName("");
    setCreateError("");
  }

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || trimmed.length > 80 || busy) return;
    setBusy(true);
    setCreateError("");
    try {
      const item = await playlistsApi.create(trimmed);
      setLists((current) => [item, ...current]);
      setName("");
      setCreating(false);
    } catch (reason) {
      setCreateError(
        reason instanceof Error ? reason.message : "Erro ao criar lista.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function rename(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const trimmed = editName.trim();
    if (!trimmed || trimmed.length > 80 || busy) return;
    setBusy(true);
    setEditError("");
    try {
      const item = await playlistsApi.rename(id, trimmed, editColor);
      setLists((current) =>
        current.map((entry) => (entry.id === id ? item : entry)),
      );
      setEditing(null);
      setOpenMenuId(null);
    } catch (reason) {
      setEditError(
        reason instanceof Error ? reason.message : "Erro ao editar lista.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function remove(item: Playlist) {
    if (
      busy ||
      !(await confirmDelete(
        "Excluir lista?",
        `A lista "${item.name}" e seus títulos serão removidos. Esta ação não pode ser desfeita.`,
        "Excluir lista",
      ))
    )
      return;
    setBusy(true);
    setError("");
    try {
      await playlistsApi.remove(item.id);
      setLists((current) => current.filter((entry) => entry.id !== item.id));
      setOpenMenuId(null);
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Erro ao excluir lista.",
      );
    } finally {
      setBusy(false);
    }
  }

  const field =
    "w-full rounded-lg border border-white/20 bg-zinc-900 px-3 py-3 text-white focus-visible:outline-2 focus-visible:outline-emerald-400";
  const button =
    "rounded-lg bg-emerald-500 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-white";

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-6 pb-28 sm:px-8 sm:py-8 md:pb-8">
      {confirmationDialog}
      {editing && (
        <dialog
          ref={dialogRef}
          aria-labelledby="playlist-editor-title"
          onCancel={(event) => {
            event.preventDefault();
            closeEditor();
          }}
          className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-zinc-900 p-5 text-zinc-100 shadow-2xl backdrop:bg-black/80 sm:p-7"
        >
          <form
            onSubmit={(event) => void rename(event, editing)}
            className="space-y-5"
          >
            <header className="flex items-center justify-between gap-3">
              <h2 id="playlist-editor-title" className="text-xl font-bold">
                Editar lista
              </h2>
              <button
                type="button"
                aria-label="Fechar edição"
                disabled={busy}
                onClick={closeEditor}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-50"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </header>
            <div>
              <label
                htmlFor="playlist-edit-name"
                className="mb-2 block font-medium"
              >
                Renomear lista
              </label>
              <input
                ref={editInputRef}
                id="playlist-edit-name"
                className={field}
                value={editName}
                onChange={(event) => setEditName(event.target.value)}
                maxLength={80}
                required
                disabled={busy}
              />
            </div>
            <div
              className="rounded-2xl border p-4"
              style={{
                borderColor: THEMES[editColor].border,
                background: `linear-gradient(135deg, ${THEMES[editColor].start}, ${THEMES[editColor].end})`,
                boxShadow: `0 8px 24px ${THEMES[editColor].glow}`,
              }}
            >
              <p
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: THEMES[editColor].accent }}
              >
                Prévia
              </p>
              <p className="mt-2 break-words text-lg font-bold">
                {editName.trim() || "Nome da lista"}
              </p>
            </div>
            <fieldset disabled={busy} className="space-y-3">
              <legend className="mb-2 font-medium">Cor da lista</legend>
              <div className="grid grid-cols-4 gap-2">
                {playlistColors.map((color) => (
                  <label
                    key={color}
                    className="flex min-w-0 cursor-pointer flex-col items-center gap-1 rounded-xl border border-white/15 px-1 py-2 text-[11px] has-checked:border-white/70 has-focus-visible:outline-2 has-focus-visible:outline-emerald-400"
                  >
                    <input
                      type="radio"
                      name="playlist-edit-color"
                      value={color}
                      checked={editColor === color}
                      onChange={() => setEditColor(color)}
                      className="sr-only"
                    />
                    <span
                      aria-hidden="true"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-zinc-950"
                      style={{ backgroundColor: THEMES[color].accent }}
                    >
                      {editColor === color ? "✓" : ""}
                    </span>
                    {THEMES[color].label}
                  </label>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setEditColor("emerald")}
                className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/60 bg-emerald-500/10 px-3 py-3 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20 focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="19"
                  height="19"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M3 12a9 9 0 1 1 2.7 6.4M3 4v8h8" />
                </svg>
                Restaurar cor padrão
              </button>
            </fieldset>
            {editError && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/40 p-3 text-sm text-red-300"
              >
                {editError}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={closeEditor}
                className="rounded-xl border border-white/25 px-4 py-3 font-semibold hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className={button}
                disabled={busy || !editName.trim()}
              >
                {busy ? "Salvando..." : "Salvar"}
              </button>
            </div>
          </form>
        </dialog>
      )}
      <h1 className="mb-2 text-3xl font-bold">Minhas listas</h1>
      <p className="mb-8 max-w-2xl text-zinc-400">
        Organize suas coleções pessoais e adicione filmes e séries.
      </p>
      <button
        ref={createTriggerRef}
        type="button"
        className={`${button} mb-8 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl sm:w-auto`}
        disabled={busy || loading}
        onClick={() => {
          setOpenMenuId(null);
          setName("");
          setCreateError("");
          setCreating(true);
        }}
      >
        + Criar lista
      </button>
      {creating && (
        <dialog
          ref={createDialogRef}
          aria-labelledby="playlist-creator-title"
          onCancel={(event) => {
            event.preventDefault();
            closeCreator();
          }}
          className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-white/15 bg-zinc-900 p-5 text-zinc-100 shadow-2xl backdrop:bg-black/80 sm:p-7"
        >
          <form onSubmit={create} className="space-y-5">
            <header className="flex items-center justify-between gap-3">
              <h2 id="playlist-creator-title" className="text-xl font-bold">
                Criar lista
              </h2>
              <button
                type="button"
                aria-label="Fechar criação"
                disabled={busy}
                onClick={closeCreator}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/5 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-50"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </header>
            <div>
              <label htmlFor="playlist-name" className="mb-2 block font-medium">
                Nome da nova lista
              </label>
              <input
                ref={createInputRef}
                id="playlist-name"
                className={field}
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={80}
                required
                disabled={busy}
                placeholder="Ex.: Filmes para assistir"
              />
            </div>
            {createError && (
              <p
                role="alert"
                className="rounded-lg border border-red-500/40 p-3 text-sm text-red-300"
              >
                {createError}
              </p>
            )}
            <div className="grid grid-cols-2 gap-3 border-t border-white/10 pt-4">
              <button
                type="button"
                disabled={busy}
                onClick={closeCreator}
                className="rounded-xl border border-white/25 px-4 py-3 font-semibold hover:bg-white/5 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className={button}
                disabled={busy || !name.trim()}
              >
                {busy ? "Criando..." : "Criar lista"}
              </button>
            </div>
          </form>
        </dialog>
      )}
      {error && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-500/40 p-4 text-red-300"
        >
          {error}
        </div>
      )}
      {loading ? (
        <p role="status" className="text-zinc-400">
          Carregando listas...
        </p>
      ) : error && lists.length === 0 ? (
        <button
          type="button"
          className={button}
          onClick={() => {
            setLoading(true);
            setRetry((value) => value + 1);
          }}
        >
          Tentar novamente
        </button>
      ) : lists.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/20 p-8 text-center text-zinc-400">
          Você ainda não criou nenhuma lista. Comece pela primeira!
        </p>
      ) : (
        <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {lists.map((item) => {
            const theme = THEMES[item.color ?? "emerald"];
            const isMenuOpen = openMenuId === item.id;
            return (
              <li key={item.id} className="min-w-0">
                <article
                  className="group relative isolate h-full overflow-visible rounded-[1.7rem] border p-5 text-zinc-100 transition duration-300 hover:-translate-y-1"
                  style={{
                    borderColor: theme.softBorder,
                    background: `linear-gradient(135deg, ${theme.start} 0%, ${theme.middle} 58%, ${theme.end} 100%)`,
                    boxShadow: `0 22px 48px ${theme.glow}, inset 0 1px 0 rgba(255,255,255,0.04)`,
                  }}
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-6 top-0 h-20 -translate-y-1/3 rounded-full blur-3xl transition duration-300 group-hover:opacity-100"
                    style={{ backgroundColor: theme.glow, opacity: 0.95 }}
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-[1px] rounded-[calc(1.7rem-1px)] border"
                    style={{ borderColor: theme.border }}
                  />
                  <div className="relative flex h-full flex-col">
                    <div className="flex items-start justify-between gap-3">
                      <div
                        className="inline-flex h-14 w-14 shrink-0 flex-col justify-center rounded-2xl border px-3"
                        style={{
                          borderColor: theme.border,
                          backgroundColor: theme.accentSoft,
                        }}
                        aria-hidden="true"
                      >
                        <span
                          className="mb-1 h-1.5 rounded-full"
                          style={{ backgroundColor: theme.accent }}
                        />
                        <span
                          className="mb-1 h-1.5 w-4/5 rounded-full"
                          style={{ backgroundColor: theme.accent }}
                        />
                        <span
                          className="h-1.5 w-3/5 rounded-full"
                          style={{ backgroundColor: theme.accent }}
                        />
                      </div>
                      <div
                        className="relative shrink-0"
                        ref={isMenuOpen ? menuRef : null}
                      >
                        <button
                          type="button"
                          aria-label={`Abrir opções da lista ${item.name}`}
                          aria-expanded={isMenuOpen}
                          onClick={() =>
                            setOpenMenuId((current) =>
                              current === item.id ? null : item.id,
                            )
                          }
                          className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-black/10 text-lg text-zinc-100 transition hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                        >
                          ⚙
                        </button>
                        {isMenuOpen && (
                          <div
                            className="absolute right-0 top-14 z-20 w-52 overflow-hidden rounded-2xl border border-white/15 bg-zinc-950/95 p-2 shadow-2xl backdrop-blur"
                            role="group"
                            aria-label={`Opções da lista ${item.name}`}
                          >
                            <button
                              type="button"
                              className="flex w-full rounded-xl px-3 py-3 text-left text-sm text-zinc-100 transition hover:bg-white/8 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400"
                              disabled={busy}
                              onClick={() => {
                                editTriggerRef.current =
                                  menuRef.current?.querySelector("button") ??
                                  null;
                                setEditError("");
                                setEditing(item.id);
                                setEditName(item.name);
                                setEditColor(item.color ?? "emerald");
                                setOpenMenuId(null);
                              }}
                            >
                              Editar lista
                            </button>
                            <button
                              type="button"
                              className="flex w-full rounded-xl px-3 py-3 text-left text-sm text-red-300 transition hover:bg-red-500/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-red-400"
                              disabled={busy}
                              onClick={() => void remove(item)}
                            >
                              Excluir lista
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="relative mt-5 flex-1">
                      <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]">
                        <span
                          className="rounded-full border px-2.5 py-1"
                          style={{
                            borderColor: theme.border,
                            color: theme.accent,
                            backgroundColor: theme.accentSoft,
                          }}
                        >
                          {item.visibility === "PUBLIC" ? "Pública" : "Privada"}
                        </span>
                        <span className="text-zinc-400">
                          Atualizada em {formatDate(item.updatedAt)}
                        </span>
                      </div>
                      <h2 className="break-words text-2xl font-bold tracking-tight">
                        {item.name}
                      </h2>
                      <p className="mt-3 min-h-12 text-sm leading-6 text-zinc-300">
                        {item.description || fallbackDescription(item)}
                      </p>
                    </div>

                    <div className="mt-6 flex items-center gap-3">
                      <Link
                        to={`/lists/${item.id}`}
                        className="inline-flex min-h-12 flex-1 items-center justify-center rounded-2xl px-4 py-3 text-sm font-semibold text-zinc-950 transition hover:brightness-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
                        style={{ backgroundColor: theme.accent }}
                      >
                        Abrir lista →
                      </Link>
                    </div>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
