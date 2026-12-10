"use client";

import { APPLY_TO_LABEL, type ApplyTo } from "@/lib/apply-to";
import { rich, tk } from "@/lib/ui-i18n";
import { Icon, type Tone } from "./Icon";
import { TARGET_ICON } from "./targetIcon";
import { useT } from "./UiLang";

export { TARGET_ICON };

const TILE: Record<Tone, string> = {
  indigo: "bg-indigo-100 text-indigo-700", amber: "bg-amber-100 text-amber-800", green: "bg-emerald-100 text-emerald-700", blue: "bg-blue-100 text-blue-700",
  sky: "bg-sky-100 text-sky-700", violet: "bg-violet-100 text-violet-700", slate: "bg-slate-200 text-slate-700", hero: "bg-indigo-700 text-white",
};

const ORDER: ApplyTo[] = ["ward", "tokyo", "national", "employer", "facility"];
const SHORT: Record<ApplyTo, string> = { ward: tk("区役所"), tokyo: tk("東京都"), national: tk("国"), employer: tk("勤務先"), facility: tk("病院") };

/**
 * 「どこに行く」の地図: 窓口ごとの件数を5枚の板で見せ、押すとその窓口の分だけに絞る。
 */
export function CounterGrid({ counts, selected, onSelect }: { counts: Record<ApplyTo, number>; selected: ApplyTo | null; onSelect: (t: ApplyTo | null) => void }) {
  const t = useT();
  return (
    <div role="group" aria-label={t("窓口で絞る")} className="grid grid-cols-5 gap-1">
      {ORDER.map((k) => {
        const m = TARGET_ICON[k];
        const on = selected === k;
        return (
          <button
            key={k}
            type="button"
            aria-pressed={on}
            aria-label={t("{label} {n}件", { label: t(APPLY_TO_LABEL[k]), n: counts[k] })}
            onClick={() => onSelect(on ? null : k)}
            className={`flex min-h-24 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-0.5 py-2 text-center transition ${on ? "border-indigo-500 bg-white ring-2 ring-indigo-300/60" : "border-slate-200 bg-white hover:border-indigo-300"} ${counts[k] === 0 ? "opacity-50" : ""}`}
          >
            <span className={`grid size-10 place-items-center rounded-xl ${TILE[m.tone]}`}><Icon name={m.icon} className="size-6" /></span>
            <span className="text-[0.8rem] leading-tight font-bold whitespace-nowrap text-ink">{t(SHORT[k])}</span>
            <span className="text-base font-bold text-ink">{rich(t("{n}<0>件</0>", { n: counts[k] }), [(s) => <span key="0" className="text-sm font-normal text-slate-500">{s}</span>])}</span>
          </button>
        );
      })}
    </div>
  );
}
