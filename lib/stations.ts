import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { stationName } from "./data-i18n";
import type { StationRow } from "./geo";
import type { Lang } from "./i18n";

type StationFile = { source: string; source_url: string; built_at: string; stations: StationRow[] };

let cache: StationFile | null = null;

/** 駅の位置表（scripts/build-stations.ts が作る data/reference/stations-13.json）。lang: 駅と路線の名前を、その言語に */
export function getStations(lang: Lang = "ja"): StationFile {
  if (!cache) cache = JSON.parse(readFileSync(join(process.cwd(), "data", "reference", "stations-13.json"), "utf8")) as StationFile;
  if (lang === "ja") return cache;
  return { ...cache, stations: cache.stations.map(([name, line, ...rest]) => [stationName(lang, name, "names"), stationName(lang, line, "lines"), ...rest] as StationRow) };
}
