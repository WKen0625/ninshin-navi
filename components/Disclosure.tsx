/** 文字を減らすための開閉（トグル）。見出しだけ見せて、押すと中身が出る。ネイティブの details で、JSなしでも開く */
export function Disclosure({ summary, children, open = false, className = "" }: { summary: string; children: React.ReactNode; open?: boolean; className?: string }) {
  return (
    <details open={open} className={`group rounded-2xl border border-slate-200 bg-white ${className}`}>
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-2 px-4 py-2 text-base font-bold text-ink [&::-webkit-details-marker]:hidden">
        <span>{summary}</span>
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 shrink-0 text-slate-500 transition group-open:rotate-90" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 6l6 6-6 6" /></svg>
      </summary>
      <div className="space-y-3 border-t border-slate-200 px-4 py-3 text-base">{children}</div>
    </details>
  );
}
