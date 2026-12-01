import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  getCatalogDetails,
  type CatalogDetails,
  type MediaType,
} from "../lib/catalog-api";
import { PlaylistPickerModal } from "./PlaylistPickerModal";
import { FavoriteButton } from "./FavoriteButton";
import { RatingControl } from "./RatingControl";
import { WatchStatusControl } from "./WatchStatusControl";

export function MediaDetailsModal() {
  const { mediaType, id } = useParams();
  const navigate = useNavigate();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [details, setDetails] = useState<CatalogDetails | null>(null);
  const [error, setError] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [message, setMessage] = useState("");
  const close = () => navigate(-1);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    let active = true;
    if (
      (mediaType !== "movie" && mediaType !== "tv") ||
      !id ||
      !/^[1-9]\d*$/.test(id) ||
      !Number.isSafeInteger(Number(id))
    ) {
      setError("Endereço de título inválido.");
      return;
    }
    getCatalogDetails(mediaType as MediaType, id)
      .then((result) => {
        if (active) setDetails(result);
      })
      .catch(() => {
        if (active) setError("Não foi possível carregar os detalhes.");
      });
    return () => {
      active = false;
    };
  }, [mediaType, id]);

  return (
    <dialog
      ref={dialogRef}
      aria-label="Detalhes do título"
      onCancel={(event) => {
        event.preventDefault();
        if (!pickerOpen) close();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) close();
      }}
      className="m-auto max-h-[92dvh] w-[min(94vw,850px)] max-w-none overflow-y-auto rounded-2xl border border-white/15 bg-zinc-950 p-0 text-zinc-100 shadow-2xl backdrop:bg-black/80"
    >
      <div className="sticky top-0 z-20 flex justify-end bg-zinc-950/90 p-3">
        <button
          type="button"
          onClick={close}
          aria-label="Fechar detalhes"
          className="rounded-full border border-white/20 bg-zinc-800 px-4 py-2 font-bold focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          ✕
        </button>
      </div>
      {error ? (
        <p role="alert" className="p-6 text-red-400">
          {error}
        </p>
      ) : !details ? (
        <p role="status" className="p-6">
          Carregando detalhes...
        </p>
      ) : (
        <article className="px-5 pb-8 sm:px-8">
          {details.backdropPath && (
            <img
              className="mb-6 max-h-64 w-full rounded-xl object-cover"
              src={`https://image.tmdb.org/t/p/w1280${details.backdropPath}`}
              alt=""
            />
          )}
          <div className="grid gap-6 sm:grid-cols-[170px_1fr]">
            {details.posterPath && (
              <img
                className="mx-auto w-44 rounded-xl sm:w-full"
                src={`https://image.tmdb.org/t/p/w342${details.posterPath}`}
                alt={`Pôster de ${details.title}`}
              />
            )}
            <div>
              <p className="text-sm text-emerald-400">
                {details.mediaType === "movie" ? "Filme" : "Série"}
              </p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                {details.title}
              </h2>
              <p className="mt-3 text-sm text-zinc-400">
                {details.releaseDate || "Data não informada"} · Nota TMDB{" "}
                {details.voteAverage.toFixed(1)} / 10
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {details.genres.map((genre) => (
                  <span
                    key={genre.id}
                    className="rounded-full border border-white/20 px-3 py-1 text-xs"
                  >
                    {genre.name}
                  </span>
                ))}
              </div>
              <FavoriteButton mediaType={details.mediaType} id={details.id} />
            </div>
          </div>
          <div className="mt-6 rounded-2xl border border-white/10 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4 shadow-lg sm:p-5">
            <RatingControl
              key={`rating-${details.mediaType}-${details.id}`}
              mediaType={details.mediaType}
              id={details.id}
            />
            <WatchStatusControl
              key={`watch-${details.mediaType}-${details.id}`}
              mediaType={details.mediaType}
              id={details.id}
            />
          </div>
          <h3 className="mt-7 text-lg font-semibold">Sinopse</h3>
          <p className="mt-2 leading-7 text-zinc-300">
            {details.overview || "Sinopse indisponível."}
          </p>
          <div className="mt-8 border-t border-white/15 pt-6">
            <button
              type="button"
              onClick={() => {
                setMessage("");
                setPickerOpen(true);
              }}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 px-5 py-3 font-semibold text-zinc-950 shadow-lg transition hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-emerald-400"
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
                <path d="M12 5v14M5 12h14" />
              </svg>
              Adicionar à playlist
            </button>
            {message && (
              <p role="status" className="mt-3 text-sm text-emerald-400">
                {message}
              </p>
            )}
          </div>
          {pickerOpen && (
            <PlaylistPickerModal
              mediaType={details.mediaType}
              id={details.id}
              title={details.title}
              onDismiss={() => setPickerOpen(false)}
              onAdded={(name) => {
                setMessage(`Adicionado à lista ${name}!`);
                setPickerOpen(false);
              }}
            />
          )}
        </article>
      )}
    </dialog>
  );
}
