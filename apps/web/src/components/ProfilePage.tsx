import { Link } from "react-router-dom";
export function ProfilePage({
  email,
  onLogout,
  loggingOut,
}: {
  email: string;
  onLogout?: () => Promise<void>;
  loggingOut?: boolean;
}) {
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
        <section className="mt-8" aria-labelledby="profile-activity">
          <h2 id="profile-activity" className="mb-3 text-lg font-semibold">
            Minha atividade
          </h2>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              {
                label: "Minhas estatísticas",
                to: "/profile/statistics",
                icon: "M4 19h16M7 15V9m5 6V5m5 10v-4",
              },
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
