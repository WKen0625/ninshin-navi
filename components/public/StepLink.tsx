import Link from "next/link";
import { APPLY_TO_LABEL, classifyApplyTo } from "@/lib/apply-to";
import type { DocumentDef } from "@/lib/next-actions";
import { windowText, type PublicStep } from "@/lib/public-model";
import { Icon, IconTile } from "../Icon";
import { TARGET_ICON } from "../targetIcon";

/**
 * 手続き1件へのリンク（題名・窓口の絵と名前・期限の1行）。
 * 題名はカードの幅いっぱいに置き、窓口の絵は下の行の名前の横に小さく置く（絵を題名の横に置くと、題名の列が細くなって縦長になる）
 */
export function StepLink({ p, documents }: { p: PublicStep; documents: DocumentDef[] }) {
  const targets = classifyApplyTo(p.step.channel, p.step.region_code);
  const mark = TARGET_ICON[targets[0] ?? "ward"];
  const w = windowText(p.step, documents);
  const when = w.until ? `期限: ${w.until}` : w.from ? `時期: ${w.from}` : "";
  return (
    <li>
      <Link href={p.url} className="card card-quiet block space-y-2 p-4 transition hover:border-indigo-300">
        <span className="flex items-start justify-between gap-3">
          <span className="min-w-0 text-lg leading-snug font-bold text-ink">{p.step.title}</span>
          <Icon name="chevron" className="mt-1 size-5 shrink-0 text-slate-400" />
        </span>
        <span className="flex items-start gap-2 text-base text-slate-600">
          <IconTile name={mark.icon} tone={mark.tone} size="size-7" />
          <span className="min-w-0">
            {targets.map((t) => APPLY_TO_LABEL[t]).join("・")}
            {p.ward ? "" : "・23区共通"}
            {when ? `・${when}` : ""}
          </span>
        </span>
      </Link>
    </li>
  );
}
