/**
 * 文字を減らすための開閉（トグル）。見出しだけ見せて、押すと中身が出る。ネイティブの details で、JSなしでも開く。
 * flush: カードの中で使うとき。中身に枠と左右の余白を付けず、カードの幅をそのまま文章に使う
 * （枠を重ねると文章の幅が狭くなり、スマホで縦長になる。2026-12-07 運営者の指摘）
 */
export function Disclosure({ summary, children, open = false, className = "", flush = false }: { summary: string; children: React.ReactNode; open?: boolean; className?: string; flush?: boolean }) {
  const head = (
    <>
      <span>{summary}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0 text-slate-500 transition group-open/d:rotate-90" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
    </>
  );
  const summaryCls = "flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2 text-base font-bold text-ink [&::-webkit-details-marker]:hidden";
  if (flush) {
    return (
      <details open={open} className={`group/d ${className}`}>
        <summary className={`${summaryCls} rounded-2xl border border-slate-200 bg-white`}>{head}</summary>
        <div className="space-y-3 pt-3 text-base">{children}</div>
      </details>
    );
  }
  return (
    <details open={open} className={`group/d rounded-2xl border border-slate-200 bg-white ${className}`}>
      <summary className={summaryCls}>{head}</summary>
      <div className="space-y-3 border-t border-slate-200 px-4 py-3 text-base">{children}</div>
    </details>
  );
}
