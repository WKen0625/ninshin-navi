import Link from "@/components/LangLink";
import { APPLY_TO_LABEL, classifyApplyTo } from "@/lib/apply-to";
import { tx } from "@/lib/data-i18n-core";
import type { Lang } from "@/lib/i18n";
import type { DocumentDef } from "@/lib/next-actions";
import { windowText, type PublicStep } from "@/lib/public-model";
import { getT } from "@/lib/ui-dict";
import { Icon, IconTile } from "../Icon";
import { TARGET_ICON } from "../targetIcon";

/**
 * 手続き1件へのリンク（題名・窓口の絵と名前・期限の1行）。
 * 題名はカードの幅いっぱいに置き、窓口の絵は下の行の名前の横に小さく置く（絵を題名の横に置くと、題名の列が細くなって縦長になる）
 * lang はページの言語。窓口の分類は日本語の欄（channel）で決める
 */
export function StepLink({ p, documents, lang = "ja" }: { p: PublicStep; documents: DocumentDef[]; lang?: Lang }) {
  const t = getT(lang);
  const targets = classifyApplyTo(p.step.channel, p.step.region_code);
  const mark = TARGET_ICON[targets[0] ?? "ward"];
  const w = windowText(p.step, documents, t);
  const when = w.until ? t("期限: {until}", { until: w.until }) : w.from ? t("時期: {from}", { from: w.from }) : "";
  // 区切り: 日本語は「・」、中国語は「、」、ほかは「, 」（中国語・韓国語に日本語の記号を使わない。lib/i18n.ts）
  const sep = lang === "ja" ? "・" : lang === "zh" ? "、" : ", ";
  const parts = [targets.map((x) => t(APPLY_TO_LABEL[x])).join(sep), ...(p.ward ? [] : [t("23区共通")]), ...(when ? [when] : [])];
  return (
    <li>
      <Link href={p.url} className="card card-quiet block space-y-2 p-4 transition hover:border-indigo-300">
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0 text-lg leading-snug font-bold text-ink">{tx(p.step, "title")}</span>
          <Icon name="chevron" className="mt-1 size-5 shrink-0 text-slate-400" />
        </span>
        <span className="flex items-start gap-2 text-base text-slate-600">
          <IconTile name={mark.icon} tone={mark.tone} size="size-7" />
          <span className="min-w-0">{parts.join(sep)}</span>
        </span>
      </Link>
    </li>
  );
}
