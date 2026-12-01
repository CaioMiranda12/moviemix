import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { profileApi, type ProfileStats } from "../lib/profile-api";
import { ratingsApi } from "../lib/ratings-api";
import { watchStatusApi } from "../lib/watch-status-api";
import { playlistsApi } from "../lib/playlists-api";
import { buildStatistics } from "../lib/statistics";

type Slice = { name: string; value: number; color: string };
type Dashboard = {
  stats: ProfileStats;
  lists: number;
  charts: ReturnType<typeof buildStatistics>;
};
const tooltipStyle = {
  backgroundColor: "#18181b",
  border: "1px solid #52525b",
  borderRadius: 12,
  color: "#fff",
};

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="min-w-0 rounded-2xl border border-white/10 bg-gradient-to-br from-zinc-900 to-zinc-950 p-4 shadow-xl sm:p-6">
      <h2 className="mb-4 text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
function Counts({ data }: { data: Slice[] }) {
  return (
    <ul className="space-y-2">
      {data.map((item) => (
        <li key={item.name} className="flex items-center gap-3 text-sm">
          <span
            aria-hidden="true"
            className="h-3 w-3 rounded-full"
            style={{ backgroundColor: item.color }}
          />
          <span className="flex-1 text-zinc-300">{item.name}</span>
          <span className="font-semibold tabular-nums">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}
function Donut({ data }: { data: Slice[] }) {
  const total = data.reduce((sum, item) => sum + item.value, 0);
  if (!total)
    return (
      <p className="py-8 text-center text-zinc-400">
        Nenhum título registrado ainda.
      </p>
    );
  return (
    <>
      <div className="relative h-56 min-w-0" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data.filter((item) => item.value > 0)}
              dataKey="value"
              nameKey="name"
              innerRadius="57%"
              outerRadius="83%"
              paddingAngle={3}
              stroke="none"
              isAnimationActive={false}
            >
              {data
                .filter((item) => item.value > 0)
                .map((item) => (
                  <Cell key={item.name} fill={item.color} />
                ))}
            </Pie>
            <Tooltip
              contentStyle={tooltipStyle}
              itemStyle={{ color: "#fff" }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-bold">{total}</span>
          <span className="text-xs text-zinc-400">Títulos</span>
        </div>
      </div>
      <Counts data={data} />
    </>
  );
}
export function StatisticsPage() {
  const [data, setData] = useState<Dashboard | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([
      profileApi.stats(),
      ratingsApi.list(),
      watchStatusApi.list(),
      playlistsApi.list(),
    ])
      .then(([stats, ratings, statuses, lists]) => {
        if (active)
          setData({
            stats,
            lists: lists.length,
            charts: buildStatistics(ratings, statuses),
          });
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);
  const stats = data?.stats;
  const statusData = stats
    ? [
        { name: "Já assisti", value: stats.watched, color: "#34d399" },
        { name: "Estou assistindo", value: stats.watching, color: "#60a5fa" },
        { name: "Quero assistir", value: stats.wantToWatch, color: "#a78bfa" },
      ]
    : [];
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-5 py-8 pb-28 sm:px-8 md:pb-8">
      <Link
        to="/profile"
        className="inline-flex min-h-11 items-center gap-2 text-sm text-emerald-300 hover:text-emerald-100"
      >
        <span aria-hidden="true">←</span> Voltar ao perfil
      </Link>
      <h1 className="mt-3 text-3xl font-bold">Minhas estatísticas</h1>
      <p className="mt-2 text-sm text-zinc-400">
        Sua atividade no MovieMix em números.
      </p>
      {error ? (
        <div className="mt-8 space-y-4">
          <p role="alert" className="text-red-300">
            Não foi possível carregar suas estatísticas.
          </p>
          <button
            className="rounded-xl border border-white/20 px-4 py-3"
            onClick={() => {
              setError(false);
              setAttempt((n) => n + 1);
            }}
          >
            Tentar novamente
          </button>
        </div>
      ) : !data || !stats ? (
        <p role="status" className="mt-8 text-zinc-400">
          Carregando estatísticas...
        </p>
      ) : (
        <div className="mt-6 space-y-5">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[
              {
                name: "Já assisti",
                value: stats.watched,
                color: "text-emerald-400",
                to: "/watching?status=WATCHED",
              },
              {
                name: "Favoritos",
                value: stats.favorites,
                color: "text-rose-400",
                to: "/my-list",
              },
              {
                name: "Minhas listas",
                value: data.lists,
                color: "text-sky-400",
                to: "/lists",
              },
              {
                name: "Nota média pessoal",
                value:
                  stats.averageRating === null
                    ? "—"
                    : `${stats.averageRating.toFixed(2).replace(".", ",")} / 5`,
                color: "text-amber-300",
                to: "/ratings",
              },
            ].map((item) => (
              <Link
                key={item.name}
                to={item.to}
                className="rounded-2xl border border-white/10 bg-gradient-to-br from-white/10 to-white/5 p-4 shadow-lg transition-colors hover:border-emerald-400/40"
              >
                <p className="text-sm text-zinc-300">{item.name}</p>
                <p
                  className={`mt-2 text-2xl font-bold tabular-nums ${item.color}`}
                >
                  {item.value}
                </p>
              </Link>
            ))}
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Meu acompanhamento">
              <Donut data={statusData} />
            </Panel>
            <Panel title="Filmes e séries já assistidos">
              <Donut data={data.charts.mediaTypes} />
            </Panel>
            <Panel title="Minhas avaliações">
              {stats.ratings === 0 ? (
                <p className="py-8 text-center text-zinc-400">
                  Você ainda não avaliou nenhum título.
                </p>
              ) : (
                <>
                  <p className="mb-2 text-sm text-zinc-400">
                    {stats.ratings} títulos avaliados
                  </p>
                  <div className="h-60 min-w-0" aria-hidden="true">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.charts.distribution}
                        margin={{ left: -20, right: 8, top: 8, bottom: 0 }}
                      >
                        <CartesianGrid
                          stroke="#3f3f46"
                          strokeDasharray="3 4"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          stroke="#a1a1aa"
                          tick={{ fontSize: 12 }}
                        />
                        <YAxis
                          allowDecimals={false}
                          stroke="#a1a1aa"
                          tick={{ fontSize: 12 }}
                        />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          itemStyle={{ color: "#fff" }}
                          cursor={{ fill: "#ffffff0d" }}
                        />
                        <Bar
                          dataKey="value"
                          name="Avaliações"
                          radius={[6, 6, 0, 0]}
                          isAnimationActive={false}
                        >
                          {data.charts.distribution.map((item) => (
                            <Cell key={item.name} fill={item.color} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <Counts data={data.charts.distribution} />
                </>
              )}
            </Panel>
            <Panel title="Últimas atualizações por mês">
              <p className="mb-4 text-sm text-zinc-400">
                Cada título é contado uma vez, no mês da sua última avaliação ou
                alteração de acompanhamento. Não representa um histórico
                completo.
              </p>
              {data.charts.monthly.length === 0 ? (
                <p className="py-8 text-center text-zinc-400">
                  Nenhuma atualização registrada.
                </p>
              ) : (
                <>
                  <div className="h-60 min-w-0" aria-hidden="true">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={data.charts.monthly}
                        margin={{ left: -20, right: 8, top: 8, bottom: 0 }}
                      >
                        <CartesianGrid
                          stroke="#3f3f46"
                          strokeDasharray="3 4"
                          vertical={false}
                        />
                        <XAxis
                          dataKey="name"
                          stroke="#a1a1aa"
                          tick={{ fontSize: 11 }}
                        />
                        <YAxis allowDecimals={false} stroke="#a1a1aa" />
                        <Tooltip
                          contentStyle={tooltipStyle}
                          itemStyle={{ color: "#fff" }}
                        />
                        <Bar
                          dataKey="value"
                          name="Títulos"
                          fill="#a78bfa"
                          radius={[6, 6, 0, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <Counts
                    data={data.charts.monthly.map((item) => ({
                      ...item,
                      color: "#a78bfa",
                    }))}
                  />
                </>
              )}
            </Panel>
          </div>
        </div>
      )}
    </main>
  );
}
