import { useEffect, useRef, useState, type FormEvent } from "react";
import { playlistsApi, type Playlist } from "../lib/playlists-api";
import type { MediaType } from "../lib/catalog-api";

type Props = {
  mediaType: MediaType;
  id: number;
  title: string;
  onDismiss: () => void;
  onAdded: (name: string) => void;
};

export function PlaylistPickerModal({
  mediaType,
  id,
  title,
  onDismiss,
  onAdded,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [lists, setLists] = useState<Playlist[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  useEffect(() => {
    let active = true;
    playlistsApi
      .list()
      .then((result) => {
        if (active) setLists(result);
      })
      .catch(() => {
        if (active) setLoadError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  async function save(playlist?: Playlist) {
    if (lock.current || (!playlist && !name.trim())) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const target = playlist ?? (await playlistsApi.create(name.trim()));
      if (!playlist) {
        setLists((previous) => [...previous, target]);
        setCreating(false);
        setName("");
      }
      await playlistsApi.addItem(target.id, mediaType, id);
      onAdded(target.name);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Não foi possível adicionar à playlist.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void save();
  }
  function dismiss() {
    if (!lock.current) onDismiss();
  }
  return (
    <dialog
      ref={ref}
      aria-label="Adicionar à playlist"
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        dismiss();
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === ref.current) dismiss();
      }}
      className="m-auto max-h-[85dvh] w-[min(92vw,480px)] max-w-none overflow-y-auto rounded-2xl border border-white/15 bg-zinc-950 p-5 text-zinc-100 shadow-2xl backdrop:bg-black/75 sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-bold">Adicionar à playlist</h2>
        <button
          type="button"
          aria-label="Fechar escolha de playlist"
          disabled={busy}
          onClick={dismiss}
          className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/15 bg-zinc-800 transition hover:border-emerald-400 disabled:opacity-50"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="h-5 w-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <path d="m6 6 12 12M18 6 6 18" />
          </svg>
        </button>
      </div>
      <p className="mt-2 text-sm text-zinc-400">{title}</p>
      <div className="mt-5 space-y-2">
        {loading ? (
          <p role="status">Carregando suas listas...</p>
        ) : loadError ? (
          <div>
            <p role="alert">Não foi possível carregar suas listas.</p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setLoadError(false);
                setAttempt((n) => n + 1);
              }}
              className="mt-2 text-emerald-400"
            >
              Tentar novamente
            </button>
          </div>
        ) : lists.length === 0 ? (
          <p className="text-sm text-zinc-400">
            Você ainda não tem listas. Crie sua primeira!
          </p>
        ) : (
          lists.map((playlist) => (
            <button
              key={playlist.id}
              type="button"
              disabled={busy}
              onClick={() => void save(playlist)}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-zinc-900 p-3 text-left transition hover:border-emerald-400 disabled:opacity-50"
            >
              <span className="break-all">{playlist.name}</span>
              <span aria-hidden="true" className="text-emerald-400">
                +
              </span>
            </button>
          ))
        )}
      </div>
      {creating ? (
        <form
          onSubmit={submit}
          className="mt-5 space-y-3 border-t border-white/10 pt-4"
        >
          <label
            htmlFor="picker-new-name"
            className="block text-sm font-medium"
          >
            Nome da nova lista
          </label>
          <input
            id="picker-new-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            disabled={busy}
            className="w-full rounded-xl border border-white/20 bg-zinc-900 p-3"
          />
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="w-full rounded-xl bg-emerald-500 p-3 font-semibold text-zinc-950 disabled:opacity-50"
          >
            Criar e adicionar
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => setCreating(false)}
            className="w-full p-2 text-zinc-300"
          >
            Cancelar criação
          </button>
        </form>
      ) : (
        <button
          type="button"
          disabled={busy || loading}
          onClick={() => setCreating(true)}
          className="mt-5 w-full rounded-xl border border-emerald-500/60 bg-emerald-500/10 p-3 font-semibold text-emerald-300 transition hover:bg-emerald-500/20 disabled:opacity-50"
        >
          + Nova lista
        </button>
      )}
      {busy && (
        <p role="status" className="mt-3 text-sm">
          Adicionando...
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {error}
        </p>
      )}
    </dialog>
  );
}
