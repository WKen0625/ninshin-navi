import type { MetadataRoute } from "next";
import { listArticles } from "@/lib/articles";
import { articleOf, columnsOf, LANGS } from "@/lib/i18n";
import { localizeHref } from "@/lib/lang-href";
import { latestVerified } from "@/lib/public-model";
import { getPublicModel, getYokohamaModel } from "@/lib/rules";
import { YOKOHAMA_WARDS } from "@/lib/wards";
import { absUrl } from "@/lib/site";

// サイトマップ（/sitemap.xml）。検索エンジンに読んでほしいページだけを並べる。
// 入力（端末に保存した状態）が無いと中身が出ない画面（今週やること・病院・お金・助成・印刷・共有）は入れない（noindex）。
// 更新日: 制度のページは出典の確認日、コラムは更新日（無ければ公開日）。
export const revalidate = 86400;

const toDate = (d: string | null | undefined) => (d ? new Date(`${d}T00:00:00+09:00`) : undefined);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const m = await getPublicModel();
  const ym = await getYokohamaModel();
  const wardPages = [...m.wardSteps.values()].flat();
  const latestData = latestVerified([...wardPages, ...m.sharedSteps].map((p) => p.step));

  // コラム（言語ごと）
  const articles = LANGS.flatMap((lang) => listArticles(lang).map((a) => ({ a, lang })));
  const latestArticle = articles.reduce<string | null>((x, { a }) => { const d = a.updated ?? a.published; return x == null || d > x ? d : x; }, null);
  const latestSite = [latestData, latestArticle].filter((x): x is string => x != null).sort().at(-1) ?? null;

  // 2026-12-10 から、すべてのページが5言語にある（/en/… など）。各ページに、ほかの言語の版を alternates で添える
  const alt = (path: string) => ({ languages: Object.fromEntries(LANGS.map((l) => [l, absUrl(localizeHref(path, l))])) });
  const everyLang = (path: string, o: Omit<MetadataRoute.Sitemap[number], "url">, foreignPriority?: number) =>
    LANGS.map((l) => ({ ...o, url: absUrl(localizeHref(path, l)), alternates: alt(path), ...(l !== "ja" && foreignPriority != null ? { priority: foreignPriority } : {}) }));
  const entries: MetadataRoute.Sitemap = [
    ...everyLang("/", { lastModified: toDate(latestSite), changeFrequency: "weekly", priority: 1 }, 0.6),
    ...everyLang("/navi", { changeFrequency: "monthly", priority: 0.8 }, 0.5),
    ...everyLang("/junbi", { changeFrequency: "monthly", priority: 0.9 }, 0.5),
    ...everyLang("/about", { changeFrequency: "yearly", priority: 0.4 }, 0.3),
    ...everyLang("/contact", { changeFrequency: "yearly", priority: 0.3 }, 0.2),
    // 企業・団体（人事・総務）向けの案内。日本語だけ
    { url: absUrl("/for-companies"), changeFrequency: "monthly" as const, priority: 0.7 },
    ...everyLang("/terms", { changeFrequency: "yearly", priority: 0.2 }, 0.1),
    ...everyLang("/policy", { changeFrequency: "yearly", priority: 0.2 }, 0.1),
    // 制度の公開ページ
    ...everyLang("/tokyo", { lastModified: toDate(latestData), changeFrequency: "weekly", priority: 0.9 }, 0.5),
    ...m.wards.flatMap((w) => everyLang(`/tokyo/${w.slug}`, { lastModified: toDate(latestVerified((m.wardSteps.get(w.code) ?? []).map((p) => p.step))), changeFrequency: "weekly", priority: 0.9 }, 0.5)),
    ...m.compare.flatMap((c) => everyLang(`/tokyo/compare/${c.topic.slug}`, { lastModified: toDate(latestVerified(c.items.map((p) => p.step))), changeFrequency: "monthly", priority: 0.8 }, 0.4)),
    ...wardPages.flatMap((p) => everyLang(p.url, { lastModified: toDate(p.step.verified_at), changeFrequency: "monthly", priority: 0.7 }, 0.4)),
    ...m.sharedSteps.flatMap((p) => everyLang(p.url, { lastModified: toDate(p.step.verified_at), changeFrequency: "monthly", priority: 0.6 }, 0.3)),
    // 横浜市の公開ページ（入口・18区・手続き1件）
    ...everyLang("/yokohama", { lastModified: toDate(latestVerified(ym.chainOf("14100").map((p) => p.step))), changeFrequency: "weekly", priority: 0.9 }, 0.5),
    ...YOKOHAMA_WARDS.flatMap((w) => everyLang(`/yokohama/${w.slug}`, { lastModified: toDate(latestVerified(ym.chainOf("14100").map((p) => p.step))), changeFrequency: "weekly", priority: 0.9 }, 0.5)),
    ...[...ym.byUrl.values()].flatMap((p) => everyLang(p.url, { lastModified: toDate(p.step.verified_at), changeFrequency: "monthly", priority: 0.7 }, 0.4)),
    // コラム
    ...LANGS.filter((l) => listArticles(l).length > 0).map((l) => ({ url: absUrl(columnsOf(l)), lastModified: toDate(latestArticle), changeFrequency: "weekly" as const, priority: 0.6, alternates: { languages: Object.fromEntries(LANGS.map((x) => [x, absUrl(columnsOf(x))])) } })),
    ...articles.map(({ a, lang }) => ({
      url: absUrl(articleOf(a.slug, lang)),
      lastModified: toDate(a.updated ?? a.published),
      changeFrequency: "monthly" as const,
      priority: 0.6,
      alternates: a.langs.length > 1 ? { languages: Object.fromEntries(a.langs.map((l) => [l, absUrl(articleOf(a.slug, l))])) } : undefined,
    })),
  ];
  return entries;
}
