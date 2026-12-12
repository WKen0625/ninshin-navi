import { existsSync, readFileSync } from "@/lib/vfs";
import { join } from "node:path";
import type { Lang } from "@/lib/i18n";
import { parseMarkdown } from "@/lib/markdown";

/** **太字** と 【要確認】 を目立たせる。メールアドレスはリンクにする */
function Inline({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|【[^】]*】|[\w.+-]+@[\w-]+(?:\.[\w-]+)+)/g);
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith("**") ? <strong key={i}>{p.slice(2, -2)}</strong>
        : p.startsWith("【") ? <mark key={i} className="bg-amber-100 px-1 text-amber-800">{p}</mark>
        : /^[\w.+-]+@[\w-]+(?:\.[\w-]+)+$/.test(p) ? <a key={i} href={`mailto:${p}`} className="link-inline">{p}</a>
        : <span key={i}>{p}</span>,
      )}
    </>
  );
}

/** 規約の本文: その言語の訳（content/legal/<name>.<lang>.md）があればそれ、無ければ日本語（<name>.md） */
function legalPath(file: string, lang: Lang): string {
  const dir = join(process.cwd(), "content", "legal");
  const translated = join(dir, `${file}.${lang}.md`);
  return lang !== "ja" && existsSync(translated) ? translated : join(dir, `${file}.md`);
}

export function LegalDocument({ file, lang = "ja" }: { file: "terms" | "privacy"; lang?: Lang }) {
  const blocks = parseMarkdown(readFileSync(legalPath(file, lang), "utf8"));
  return (
    <article className="space-y-4 text-base">
      {/* プライバシーポリシーは 2026-12-10、利用規約は 2026-12-13（弁護士と協議した版の無料サービスの分。有料の分は docs/legal/ に保管し、まだ出さない）に公開版 */}
      {blocks.map((b, i) =>
        b.type === "h1" ? <h1 key={i} className="h-page">{b.text}</h1>
        : b.type === "h2" ? <h2 key={i} className="h-section pt-2">{b.text}</h2>
        : b.type === "h3" ? <h3 key={i} className="font-bold">{b.text}</h3>
        : b.type === "ul" ? <ul key={i} className="list-disc space-y-1 pl-6">{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ul>
        : b.type === "ol" ? <ol key={i} className="list-decimal space-y-1 pl-6">{b.items.map((t, j) => <li key={j}><Inline text={t} /></li>)}</ol>
        : b.type === "quote" ? <blockquote key={i} className="notice notice-muted whitespace-pre-line"><Inline text={b.text} /></blockquote>
        : b.type === "p" ? <p key={i} className="whitespace-pre-line"><Inline text={b.text} /></p>
        : null,
      )}
    </article>
  );
}
