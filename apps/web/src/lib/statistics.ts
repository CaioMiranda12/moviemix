import type { RatingItem } from "./ratings-api";
import type { WatchStatusItem } from "./watch-status-api";

export function buildStatistics(
  ratings: RatingItem[],
  statuses: WatchStatusItem[],
) {
  const distribution = [1, 2, 3, 4, 5].map((score, index) => ({
    name: `${score} ★`,
    value: ratings.filter((item) => item.score === score).length,
    color: ["#fb7185", "#fb923c", "#facc15", "#60a5fa", "#34d399"][index],
  }));
  const watched = statuses.filter((item) => item.status === "WATCHED");
  const mediaTypes = [
    {
      name: "Filmes",
      value: watched.filter((item) => item.mediaType === "movie").length,
      color: "#34d399",
    },
    {
      name: "Séries",
      value: watched.filter((item) => item.mediaType === "tv").length,
      color: "#818cf8",
    },
  ];
  const lastUpdates = new Map<string, string>();
  for (const item of [...ratings, ...statuses]) {
    const date = new Date(item.updatedAt);
    if (!Number.isFinite(date.getTime())) continue;
    const key = `${item.mediaType}:${item.id}`;
    const iso = date.toISOString();
    if (iso > (lastUpdates.get(key) ?? "")) lastUpdates.set(key, iso);
  }
  const monthly = new Map<string, number>();
  for (const iso of lastUpdates.values()) {
    const month = iso.slice(0, 7);
    monthly.set(month, (monthly.get(month) ?? 0) + 1);
  }
  return {
    distribution,
    mediaTypes,
    monthly: [...monthly.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, value]) => ({
        name: `${month.slice(5)}/${month.slice(0, 4)}`,
        value,
      })),
  };
}
