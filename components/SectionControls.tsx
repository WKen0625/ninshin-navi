"use client";

import { useEffect, useState } from "react";

const sections = () => [...document.querySelectorAll<HTMLDetailsElement>("details[data-article-section]")];

/**
 * コラムの章（閉じた見出しの並び）の上に置く、ひとこと（「見出しを押すと開きます」）と「ぜんぶ開く／閉じる」。
 * あわせて、ページの中のリンク（#offer-… など）の行き先が閉じた章の中にあるとき、先にその章を開く。
 * （Chrome は自動で開くが、Safari は開かない。開かないと、押しても何も起きないように見える）。印刷のときは全部開く。
 * JSが動かなくても、章は1つずつ押して開ける（ネイティブの details）。
 */
export function SectionControls({ hint, openAll, closeAll }: { hint: string; openAll: string; closeAll: string }) {
  const [allOpen, setAllOpen] = useState(false);
  useEffect(() => {
    const reveal = (id: string) => {
      const el = id ? document.getElementById(id) : null;
      if (!el) return null;
      for (let d = el.closest("details"); d; d = d.parentElement?.closest("details") ?? null) d.open = true;
      return el;
    };
    const fromHash = () => {
      try {
        return decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return "";
      }
    };
    // #〜 つきで開いたとき
    reveal(fromHash())?.scrollIntoView();
    // ページの中のリンクを押したとき（移動の前に開いておけば、ブラウザがそのまま行き先へ動かす）
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="#"]');
      const id = a?.getAttribute("href")?.slice(1);
      if (id) reveal(id);
    };
    const onToggle = () => {
      const all = sections();
      setAllOpen(all.length > 0 && all.every((d) => d.open));
    };
    const onPrint = () => sections().forEach((d) => (d.open = true));
    document.addEventListener("click", onClick, true);
    document.addEventListener("toggle", onToggle, true);
    window.addEventListener("beforeprint", onPrint);
    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("toggle", onToggle, true);
      window.removeEventListener("beforeprint", onPrint);
    };
  }, []);
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
      {/* ひとことが長い言語・小さい画面では、ボタンを下の行へ（横に並べて文章を細くしない） */}
      <p className="min-w-[10em] flex-1 text-base text-slate-500">{hint}</p>
      <button type="button" onClick={() => { const next = !allOpen; sections().forEach((d) => (d.open = next)); setAllOpen(next); }} className="btn btn-quiet min-h-11 shrink-0 px-4 text-base">
        {allOpen ? closeAll : openAll}
      </button>
    </div>
  );
}
