import type { Lang } from "@/lib/i18n";
import { PHASE_INFO, PHASES, type Phase } from "@/lib/journey";
import { getT } from "@/lib/ui-dict";
import { IconTile } from "../Icon";

/** 時期ごとの件数（5段階の道）。押すとその時期の見出しへ。lang はページの言語 */
export function PhaseCounts({ counts, lang = "ja" }: { counts: Record<Phase, number>; lang?: Lang }) {
  const t = getT(lang);
  return (
    <nav aria-label={t("時期で移動")} className="card">
      <ol className="grid grid-cols-5 gap-1">
        {PHASES.map((ph) => (
          <li key={ph}>
            <a href={`#${ph}`} className="flex flex-col items-center gap-1 rounded-xl p-1 text-center hover:bg-indigo-50">
              <IconTile name={PHASE_INFO[ph].icon} tone={counts[ph] > 0 ? "indigo" : "slate"} size="size-10" />
              <span className="text-[0.85rem] leading-tight font-bold whitespace-nowrap text-ink">{t(PHASE_INFO[ph].short)}</span>
              {/* 数と「件」は、字の大きさを変えて並べる（{n}件 の文の中で、数だけを大きく） */}
              <span className="text-base font-bold text-ink">{counts[ph]}<span className="text-sm font-normal text-slate-500">{t("件")}</span></span>
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
