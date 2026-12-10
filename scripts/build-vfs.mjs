// サーバーが動いているときに読む文章・データのファイルを、1つのモジュール（lib/generated/vfs-data.js）にまとめる。
// Cloudflare Workers にはプロジェクトのファイルが置かれないので、ここにまとめたものを lib/vfs.ts が読む。
// 手元・Vercel ではディスクのファイルを先に読むので、これが古くても表示は変わらない（build と postinstall で作り直す）。
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = process.cwd();
const ROOTS = [
  "content/articles",
  "content/shop",
  "content/legal",
  "locales/ui",
  "data/i18n",
  "data/reference/postal-13.json",
  "data/reference/stations-13.json",
  "data/service-area.yaml",
  "data/surveys.yaml",
];
const EXT = /\.(md|ya?ml|json)$/;
const SKIP = new Set(["content/articles/ALL.md"]);

const files = {};
function add(abs) {
  const rel = relative(root, abs).split(sep).join("/");
  if (SKIP.has(rel) || !EXT.test(rel)) return;
  files[rel] = readFileSync(abs, "utf8");
}
function walk(abs) {
  if (!existsSync(abs)) return;
  if (statSync(abs).isDirectory()) for (const f of readdirSync(abs).sort()) walk(join(abs, f));
  else add(abs);
}
for (const r of ROOTS) walk(join(root, r));

const out = join(root, "lib", "generated");
mkdirSync(out, { recursive: true });
writeFileSync(join(out, "vfs-data.js"), `// 自動生成（scripts/build-vfs.mjs）。手で直さない。\nexport default ${JSON.stringify(files)};\n`);
const bytes = Object.values(files).reduce((n, s) => n + Buffer.byteLength(s), 0);
console.log(`vfs: ${Object.keys(files).length} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);
