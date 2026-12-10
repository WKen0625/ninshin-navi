// Cloudflare Workers ではプロジェクトのファイルがディスクに無い。
// そのときも、build 時にまとめた中身（lib/generated/vfs-data.js）から同じ内容が読めること。
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

const realCwd = process.cwd();

async function withoutDisk<T>(fn: () => Promise<T>): Promise<T> {
  const empty = mkdtempSync(join(tmpdir(), "vfs-"));
  // Workers の入口（cloudflare/worker.mjs）と同じく、まとめた中身を globalThis に置く
  const g = globalThis as { __TSUGIRAKU_VFS__?: Record<string, string> };
  g.__TSUGIRAKU_VFS__ = (await import("@/lib/generated/vfs-data.js")).default;
  vi.spyOn(process, "cwd").mockReturnValue(empty);
  vi.resetModules();
  try {
    return await fn();
  } finally {
    delete g.__TSUGIRAKU_VFS__;
    vi.restoreAllMocks();
    vi.resetModules();
  }
}

describe("vfs（ディスクに無いときはまとめた中身から読む）", () => {
  beforeAll(() => {
    execFileSync("node", ["scripts/build-vfs.mjs"], { cwd: realCwd });
  });
  afterEach(() => vi.restoreAllMocks());

  it("記事の一覧・本文が同じ", async () => {
    const disk = await import("@/lib/articles");
    const ja = disk.listArticles("ja");
    const en = disk.listArticles("en");
    const one = disk.getArticle(ja[0].slug, "ja");
    expect(ja.length).toBeGreaterThan(0);
    await withoutDisk(async () => {
      const b = await import("@/lib/articles");
      expect(b.listArticles("ja")).toEqual(ja);
      expect(b.listArticles("en")).toEqual(en);
      expect(b.getArticle(ja[0].slug, "ja")).toEqual(one);
    });
  });

  it("画面の辞書・データの訳・商品・準備リストが同じ", async () => {
    const dict = (await import("@/lib/ui-dict")).loadDict("ru");
    const tr = (await import("@/lib/data-i18n")).loadTr("zh");
    const products = (await import("@/lib/products")).loadProducts("ko");
    const junbi = (await import("@/lib/products")).loadJunbi("en");
    expect(Object.keys(dict).length).toBeGreaterThan(100);
    await withoutDisk(async () => {
      expect((await import("@/lib/ui-dict")).loadDict("ru")).toEqual(dict);
      expect((await import("@/lib/data-i18n")).loadTr("zh")).toEqual(tr);
      expect((await import("@/lib/products")).loadProducts("ko")).toEqual(products);
      expect((await import("@/lib/products")).loadJunbi("en")).toEqual(junbi);
    });
  });

  it("郵便番号・駅・対応地域・アンケートが同じ", async () => {
    const postal = (await import("@/lib/postal")).getPostalSource();
    const stations = (await import("@/lib/stations")).getStations("ja");
    const area = (await import("@/lib/service-area")).loadServiceArea();
    const surveys = (await import("@/lib/surveys-server")).loadSurveys("en");
    await withoutDisk(async () => {
      expect((await import("@/lib/postal")).getPostalSource()).toEqual(postal);
      expect((await import("@/lib/stations")).getStations("ja")).toEqual(stations);
      expect((await import("@/lib/service-area")).loadServiceArea()).toEqual(area);
      expect((await import("@/lib/surveys-server")).loadSurveys("en")).toEqual(surveys);
    });
  });

  it("規約・ポリシーの本文が読める", async () => {
    await withoutDisk(async () => {
      const vfs = await import("@/lib/vfs");
      for (const f of ["terms.md", "privacy.md", "privacy.en.md", "privacy.ru.md"]) {
        expect(vfs.existsSync(join(process.cwd(), "content", "legal", f))).toBe(true);
        expect(vfs.readFileSync(join(process.cwd(), "content", "legal", f), "utf8").length).toBeGreaterThan(500);
      }
      expect(vfs.existsSync(join(process.cwd(), "content", "legal", "nothing.md"))).toBe(false);
      expect(() => vfs.readFileSync(join(process.cwd(), "secret.env"), "utf8")).toThrow(/ENOENT/);
    });
  });

  it("中身が置かれていなければ読めない（テストが本当にディスクを使っていないことの確認）", async () => {
    const empty = mkdtempSync(join(tmpdir(), "vfs-"));
    vi.spyOn(process, "cwd").mockReturnValue(empty);
    vi.resetModules();
    const vfs = await import("@/lib/vfs");
    expect(vfs.existsSync(join(empty, "content", "legal", "terms.md"))).toBe(false);
    vi.resetModules();
  });
});
