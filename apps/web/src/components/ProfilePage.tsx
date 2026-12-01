import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { profileApi, type ProfileStats } from "../lib/profile-api";

type Metric = {
  label: string;
  value: string;
  description: string;
  to: string;
};

export function ProfilePage({
  email,
  onLogout,
  loggingOut,
}: {
  email: string;
  onLogout?: () => Promise<void>;
  loggingOut?: boolean;
}) {
  const [stats, setStats] = useState<ProfileStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    profileApi
      .stats()
      .then((result) => {
        if (active) {
          setStats(result);
          setError("");
        }
      })
      .catch((reason: unknown) => {
        if (active) {
          setStats(null);
          setError(
            reason instanceof Error
              ? reason.message
              : "Erro ao carregar estatísticas.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  const metrics: Metric[] = stats
    ? [
        {
          label: "Favoritos",
          value: String(stats.favorites),
          description: "Títulos favoritos",
          to: "/my-list",
        },
        {
          label: "Quero assistir",
          value: String(stats.wantToWatch),
          description: "Títulos planejados",
          to: "/watching?status=WANT_TO_WATCH",
        },
        {
          label: "Assistindo",
          value: String(stats.watching),
          description: "Em andamento",
          to: "/watching?status=WATCHING",
        },
        {
          label: "Concluídos",
          value: String(stats.watched),
          description: "Títulos finalizados",
          to: "/watching?status=WATCHED",
        },
        {
          label: "Avaliações",
          value: String(stats.ratings),
          description: "Notas registradas",
          to: "/ratings",
        },
        {
          label: "Nota média",
          value:
            stats.averageRating === null
              ? "—"
              : `${stats.averageRating.toFixed(2).replace(".", ",")} / 5`,
          description:
            stats.averageRating === null
              ? "Nenhuma avaliação ainda"
              : "Média das suas avaliações",
          to: "/ratings",
        },
      ]
    : [];

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-8 pb-28 sm:px-8 md:pb-8">
      <section className="py-10">
        <div className="flex items-center gap-4">
          <div
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-500/10 text-2xl font-bold text-emerald-400"
            aria-hidden="true"
          >
            {email.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl font-bold">Meu perfil</h1>
            <p className="mt-1 break-all text-sm text-zinc-400">{email}</p>
          </div>
        </div>
        <h2 className="mt-8 text-lg font-semibold">Resumo da atividade</h2>
        {loading ? (
          <p role="status" className="mt-8 text-zinc-400">
            Carregando estatísticas...
          </p>
        ) : error ? (
          <div className="mt-8 space-y-4">
            <p role="alert" className="text-red-400">
              {error}
            </p>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setAttempt((n) => n + 1);
              }}
              className="rounded-xl border border-white/20 px-4 py-2 hover:bg-white/10"
            >
              Tentar novamente
            </button>
          </div>
        ) : (
          <div
            className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3"
            aria-label="Estatísticas pessoais"
          >
            {metrics.map((metric) => (
              <Link
                key={metric.label}
                to={metric.to}
                className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/5 p-4 shadow-lg transition sm:p-6 hover:border-emerald-400/40 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <p className="text-sm font-medium text-zinc-300">
                  {metric.label}
                </p>
                <p className="mt-3 text-3xl font-bold text-emerald-400">
                  {metric.value}
                </p>
                <p className="mt-2 text-sm text-zinc-400">
                  {metric.description}
                </p>
              </Link>
            ))}
          </div>
        )}
        <section className="mt-8" aria-labelledby="profile-activity">
          <h2 id="profile-activity" className="mb-3 text-lg font-semibold">
            Minha atividade
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              {
                label: "Minhas listas",
                to: "/lists",
                icon: "M4 6h16M4 12h16M4 18h10",
              },
              {
                label: "Minhas avaliações",
                to: "/ratings",
                icon: "m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z",
              },
              {
                label: "Estou assistindo",
                to: "/watching?status=WATCHING",
                icon: "m9 5 11 7-11 7z",
              },
              {
                label: "Quero assistir",
                to: "/watching?status=WANT_TO_WATCH",
                icon: "M6 3h12v18l-6-4-6 4z",
              },
              {
                label: "Já assisti",
                to: "/watching?status=WATCHED",
                icon: "m5 12 4 4L19 6",
              },
              {
                label: "Meus favoritos",
                to: "/my-list",
                icon: "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
              },
            ].map(({ label, to, icon }) => (
              <Link
                key={label}
                to={to}
                className="flex min-h-14 items-center gap-3 rounded-xl border border-white/10 bg-zinc-900 px-4 py-3 shadow-md transition-colors hover:border-emerald-400/40 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <svg
                  aria-hidden="true"
                  width="22"
                  height="22"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="shrink-0 text-emerald-400"
                >
                  <path d={icon} />
                </svg>
                <span className="flex-1 font-medium">{label}</span>
                <svg
                  aria-hidden="true"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-zinc-400"
                >
                  <path d="m9 6 6 6-6 6" />
                </svg>
              </Link>
            ))}
          </div>
        </section>
        {onLogout && (
          <section className="mt-8 md:hidden" aria-labelledby="profile-account">
            <h2 id="profile-account" className="mb-3 text-lg font-semibold">
              Minha conta
            </h2>
            <button
              type="button"
              onClick={() => void onLogout()}
              disabled={loggingOut}
              className="min-h-14 w-full rounded-xl border border-red-400/20 bg-zinc-900 px-4 py-3 text-left font-medium text-red-300 transition-colors hover:bg-red-500/10 disabled:opacity-60"
            >
              {loggingOut ? "Saindo..." : "Sair da conta"}
            </button>
          </section>
        )}
      </section>
    </main>
  );
}
