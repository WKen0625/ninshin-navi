import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { loadTr } from "./data-i18n";
import type { Lang } from "./i18n";
import { normalizeOptions, type Survey, type SurveyField } from "./surveys";

type RawField = Omit<SurveyField, "options"> & { options?: unknown[]; option_suffix?: string };
type RawSurvey = Omit<Survey, "fields"> & { fields: RawField[] };

let cache: Survey[] | null = null;

const cacheByLang = new Map<Lang, Survey[]>();

/**
 * data/surveys.yaml を読む（質問の追加・変更でコードを変えない）。
 * lang: 題・説明・欄の名前・選択肢の名前を、その言語の訳（data/i18n/<言語>/surveys.yaml）に替える。送る値は変えない
 */
export function loadSurveys(lang: Lang = "ja"): Survey[] {
  const hit = lang === "ja" ? cache : cacheByLang.get(lang);
  if (hit && process.env.NODE_ENV === "production") return hit;
  const raw = parse(readFileSync(join(process.cwd(), "data", "surveys.yaml"), "utf8")) as { surveys: RawSurvey[] };
  const trs = lang === "ja" ? null : loadTr(lang).get("surveys");
  const out = raw.surveys.map((s) => {
    const tr = trs?.get(s.id) ?? {};
    return {
      id: s.id,
      title: tr.title ?? s.title,
      reward_text: tr.reward_text ?? s.reward_text,
      target_table: s.target_table,
      fields: s.fields.map(({ option_suffix, options, ...f }, i) => {
        const suffix = tr[`fields.${i}.option_suffix`] ?? option_suffix;
        const opts = options ? normalizeOptions(options, suffix) : undefined;
        return {
          ...f,
          label: tr[`fields.${i}.label`] ?? f.label,
          ...(opts ? { options: opts.map((o, j) => ({ ...o, label: tr[`fields.${i}.options.${j}.label`] ?? o.label })) } : {}),
        };
      }),
    };
  });
  if (lang === "ja") cache = out;
  else cacheByLang.set(lang, out);
  return out;
}

/** reporter_hash = sha256(端末ごとのランダムID + サーバー側の秘密値)。端末IDそのものは保存しない。 */
export function reporterHash(deviceId: string, secret: string): string {
  return createHash("sha256").update(`${deviceId}:${secret}`).digest("hex");
}

export const isDeviceId = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f-]{36}$/.test(v);
