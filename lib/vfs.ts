// 文章・データのファイルを読む（node:fs と同じ形）。
// ディスクにあればディスクから（手元・Vercel・テスト）。無ければ build 時にまとめた中身から（Cloudflare Workers）。
// まとめる範囲は scripts/build-vfs.mjs。ここに無いファイルを Workers で読むと ENOENT になる。
// まとめた中身は Workers の入口（cloudflare/worker.mjs）が globalThis に1つだけ置く
// （ここで import すると Next のサーバーの部品ごとに複製され、Workers の大きさの上限を超える）。
import * as fs from "node:fs";
import { relative, sep } from "node:path";

const g = globalThis as { __TSUGIRAKU_VFS__?: Record<string, string> };
const EMPTY: Record<string, string> = {};
let files = EMPTY;
let dirs: Map<string, Map<string, boolean>> | null = null;

/** globalThis に置かれた中身を使う（置かれ直したら索引も作り直す） */
function load(): void {
  const cur = g.__TSUGIRAKU_VFS__ ?? EMPTY;
  if (cur !== files) {
    files = cur;
    dirs = null;
  }
}

function rel(p: string): string {
  return relative(process.cwd(), p).split(sep).join("/");
}

/** フォルダ → 中の名前 → フォルダか */
function dirIndex(): Map<string, Map<string, boolean>> {
  load();
  if (dirs) return dirs;
  dirs = new Map();
  for (const key of Object.keys(files)) {
    const parts = key.split("/");
    for (let i = 0; i < parts.length; i++) {
      const parent = parts.slice(0, i).join("/");
      const m = dirs.get(parent) ?? new Map<string, boolean>();
      m.set(parts[i], i < parts.length - 1);
      dirs.set(parent, m);
    }
  }
  return dirs;
}

function onDisk(p: string): boolean {
  try {
    return fs.existsSync(p);
  } catch {
    return false;
  }
}

export function existsSync(p: string): boolean {
  if (onDisk(p)) return true;
  load();
  const r = rel(p);
  return r in files || dirIndex().has(r);
}

export function readFileSync(p: string, _encoding: "utf8"): string {
  if (onDisk(p)) return fs.readFileSync(p, "utf8");
  load();
  const r = rel(p);
  if (r in files) return files[r];
  throw new Error(`ENOENT: ${r}（scripts/build-vfs.mjs のまとめる範囲に入っていない）`);
}

type Entry = { name: string; isDirectory(): boolean; isFile(): boolean };

export function readdirSync(p: string): string[];
export function readdirSync(p: string, opts: { withFileTypes: true }): Entry[];
export function readdirSync(p: string, opts?: { withFileTypes: true }): string[] | Entry[] {
  if (onDisk(p)) return opts?.withFileTypes ? fs.readdirSync(p, { withFileTypes: true }) : fs.readdirSync(p);
  const m = dirIndex().get(rel(p));
  if (!m) throw new Error(`ENOENT: ${rel(p)}`);
  const names = [...m.keys()].sort();
  if (!opts?.withFileTypes) return names;
  return names.map((name) => ({ name, isDirectory: () => m.get(name)!, isFile: () => !m.get(name) }));
}

export function statSync(p: string): { isDirectory(): boolean; isFile(): boolean } {
  if (onDisk(p)) return fs.statSync(p);
  load();
  const r = rel(p);
  if (r in files) return { isDirectory: () => false, isFile: () => true };
  if (dirIndex().has(r)) return { isDirectory: () => true, isFile: () => false };
  throw new Error(`ENOENT: ${r}`);
}
