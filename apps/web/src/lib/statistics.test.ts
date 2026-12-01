import { describe, expect, it } from "vitest";
import { buildStatistics } from "./statistics";
import type { RatingItem } from "./ratings-api";
import type { WatchStatusItem } from "./watch-status-api";
const base = {
  id: 1,
  mediaType: "movie" as const,
  title: "Filme",
  overview: "",
  posterPath: null,
  releaseDate: "",
  updatedAt: "2026-11-01T12:00:00Z",
};
describe("estatísticas pessoais", () => {
  it("calcula dados vazios sem inventar atividade", () => {
    const result = buildStatistics([], []);
    expect(result.distribution.map((item) => item.value)).toEqual([
      0, 0, 0, 0, 0,
    ]);
    expect(result.mediaTypes.map((item) => item.value)).toEqual([0, 0]);
    expect(result.monthly).toEqual([]);
  });
  it("separa filmes e séries, conta notas e usa somente a última atualização de cada título", () => {
    const ratings: RatingItem[] = [
      { ...base, score: 5 },
      { ...base, mediaType: "tv", score: 3 },
    ];
    const statuses: WatchStatusItem[] = [
      { ...base, status: "WATCHED", updatedAt: "2026-12-01T12:00:00Z" },
      { ...base, mediaType: "tv", status: "WATCHING" },
    ];
    const result = buildStatistics(ratings, statuses);
    expect(result.distribution.map((item) => item.value)).toEqual([
      0, 0, 1, 0, 1,
    ]);
    expect(result.mediaTypes.map((item) => item.value)).toEqual([1, 0]);
    expect(result.monthly).toEqual([
      { name: "11/2026", value: 1 },
      { name: "12/2026", value: 1 },
    ]);
  });
});
