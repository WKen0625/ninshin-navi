import "server-only";
// 商品の例（content/shop/products.yaml）と出産準備リスト（content/shop/junbi.yaml）。
// 商品はコラムの [[product:<id>]] と、出産準備リストの商品ボックスで使う。おすすめ順ではなく「選ぶときの例」。
// 外国語の画面に出す文（品目・商品名・事実・比較表の項目・絵の名前・出産準備リストの文）は content/shop/i18n/<言語>.yaml。
// 日本語の YAML の id をキーにして、画面に出る欄だけを重ねる（リンク・ASIN・楽天の検索語・A8 の広告コードは日本語の YAML のまま。訳さない）。

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { z } from "zod";
import { a8Kind } from "./a8";
import type { Lang } from "./i18n";
import { isIllustKind } from "./illust";

const productSchema = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  item: z.string().min(1),
  name: z.string().min(1),
  asin: z.string().regex(/^[A-Z0-9]{10}$/).nullish(),
  rakuten_keyword: z.string().nullish(),
  /**
   * A8 の広告コード（バナーかテキスト）。A8 の管理画面でコピーしたHTMLを、改変せずにそのまま入れる（A8 の規約）。
   * 形が A8 のものと一致しないと読み込みで止める（lib/a8.ts）。提携が承認された案件だけ
   */
  a8_html: z.string().refine((h) => a8Kind(h) !== null, "a8_html は A8 の広告コードをそのまま入れる（バナーかテキスト）").nullish(),
  /** サービス（銀行・スマホなど）の公式ページ。提携の広告コード（a8_html）が無いあいだは、ここへの普通のリンクを出す（PR の印は付けない） */
  official_url: z.string().url().nullish(),
  /** 箱に出す短い事実（例: 在留カードで申し込める・英語の画面あり）。出典は記事の側に書く */
  note: z.string().nullish(),
  /** 商品の絵の種類（lib/illust.ts）。写真が無いときに箱と比較表に出す */
  illust: z.string().refine(isIllustKind, "illust は lib/illust.ts の種類から選ぶ"),
  /** 比較表（[[compare:...]]）に出す項目。メーカー公表の事実だけ（例: 対象月齢・重さ・洗えるか）。価格は書かない */
  specs: z.record(z.string(), z.string()).nullish(),
});
const productsFile = z.strictObject({ checked_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), products: z.array(productSchema) });

const junbiItem = z.strictObject({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  why: z.string().min(1),
  product: z.string().nullish(),
  article: z.string().startsWith("/").nullish(),
  source_url: z.string().url().nullish(),
});
const junbiFile = z.strictObject({
  groups: z.array(z.strictObject({ id: z.string(), title: z.string(), from_week: z.number().int(), to_week: z.number().int(), lead: z.string().nullish(), items: z.array(junbiItem) })),
});

/**
 * 商品の写真（content/shop/product-photos.json）。楽天の公式API（楽天市場商品検索）で取った画像と、その商品へのアフィリエイトリンクだけ。
 * 画像の転載・Amazon の商品ページからのコピーはしない（各規約）。ファイルが無ければ写真なし（絵を出す）。
 */
const photoSchema = z.strictObject({
  src: z.string().regex(/^https:\/\/thumbnail\.image\.rakuten\.co\.jp\/[^\s"'<>]+$/, "写真は楽天の公式APIが返す画像URLだけ"),
  href: z.string().regex(/^https:\/\/hb\.afl\.rakuten\.co\.jp\/[^\s"'<>]+$/, "リンクは楽天アフィリエイトのURLだけ"),
  alt: z.string().min(1),
  shop: z.string().nullish(),
  item_code: z.string().nullish(),
});
const photosFile = z.strictObject({ checked_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), source: z.literal("rakuten-ichiba-item-search"), photos: z.record(z.string(), photoSchema) });

/**
 * 外国語の文（content/shop/i18n/<言語>.yaml）。キーは日本語の YAML の id。訳が無い欄は日本語のまま出る。
 * - spec_labels: 比較表の項目の名前（日本語の specs のキー → 訳）。同じ項目は、どの商品でも同じ訳
 * - illust: 絵の種類の名前（lib/illust.ts の ILLUST_LABELS のキー → 訳）
 * - products.<id>: item・name・note・specs（日本語の specs のキー → 値の訳）
 * - junbi.<グループの id>: title・lead・items.<項目の id>（name・why）
 */
const trText = z.string().min(1);
const overlayFile = z.strictObject({
  spec_labels: z.record(z.string(), trText).default({}),
  illust: z.record(z.string(), trText).default({}),
  products: z.record(z.string(), z.strictObject({ item: trText.nullish(), name: trText.nullish(), note: trText.nullish(), specs: z.record(z.string(), trText).nullish() })).default({}),
  junbi: z.record(z.string(), z.strictObject({ title: trText.nullish(), lead: trText.nullish(), items: z.record(z.string(), z.strictObject({ name: trText.nullish(), why: trText.nullish() })).default({}) })).default({}),
});
type Overlay = z.infer<typeof overlayFile>;

export type ProductPhoto = z.infer<typeof photoSchema>;
export type Product = z.infer<typeof productSchema> & { checked_at: string; photo?: ProductPhoto | null; /** 絵の種類の名前（外国語のときだけ。日本語は lib/illust.ts の名前） */ illust_label?: string | null };
export type JunbiGroup = z.infer<typeof junbiFile>["groups"][number];

const dir = () => join(process.cwd(), "content", "shop");

/** その言語の訳（日本語・ファイルが無いときは null） */
export function loadShopOverlay(lang: Lang): Overlay | null {
  if (lang === "ja") return null;
  const file = join(dir(), "i18n", `${lang}.yaml`);
  if (!existsSync(file)) return null;
  return overlayFile.parse(parse(readFileSync(file, "utf8")) ?? {});
}

function loadPhotos(): Record<string, ProductPhoto> {
  const file = join(dir(), "product-photos.json");
  if (!existsSync(file)) return {};
  return photosFile.parse(JSON.parse(readFileSync(file, "utf8"))).photos;
}

/** 商品の一覧。lang を渡すと、画面に出る欄をその言語の訳にする（リンク・ASIN・A8 の広告コードは変えない） */
export function loadProducts(lang: Lang = "ja"): Map<string, Product> {
  const f = productsFile.parse(parse(readFileSync(join(dir(), "products.yaml"), "utf8")));
  const photos = loadPhotos();
  for (const id of Object.keys(photos)) if (!f.products.some((p) => p.id === id)) throw new Error(`product-photos.json: "${id}" が products.yaml に無い`);
  const tr = loadShopOverlay(lang);
  if (tr) for (const id of Object.keys(tr.products)) if (!f.products.some((p) => p.id === id)) throw new Error(`shop/i18n/${lang}.yaml: "${id}" が products.yaml に無い`);
  return new Map(
    f.products.map((p) => {
      const base: Product = { ...p, checked_at: f.checked_at, photo: photos[p.id] ?? null };
      if (!tr) return [p.id, base];
      const o = tr.products[p.id];
      const specs = p.specs ? Object.fromEntries(Object.entries(p.specs).map(([k, v]) => [tr.spec_labels[k] ?? k, o?.specs?.[k] ?? v])) : p.specs;
      const name = o?.name ?? p.name;
      return [
        p.id,
        {
          ...base,
          item: o?.item ?? p.item,
          name,
          note: p.note ? (o?.note ?? p.note) : p.note,
          specs,
          illust_label: tr.illust[p.illust] ?? null,
          // 写真の説明（楽天の商品名。日本語）は、外国語のページでは商品名の訳にする
          photo: base.photo ? { ...base.photo, alt: name } : base.photo,
        },
      ];
    }),
  );
}

/** 出産準備リスト。lang を渡すと、題・説明・項目の名前と理由をその言語の訳にする */
export function loadJunbi(lang: Lang = "ja"): JunbiGroup[] {
  const f = junbiFile.parse(parse(readFileSync(join(dir(), "junbi.yaml"), "utf8")));
  const products = loadProducts();
  for (const g of f.groups) for (const i of g.items) if (i.product && !products.has(i.product)) throw new Error(`junbi.yaml: ${i.id} の product "${i.product}" が products.yaml に無い`);
  const tr = loadShopOverlay(lang);
  if (!tr) return f.groups;
  for (const [gid, g] of Object.entries(tr.junbi)) {
    const base = f.groups.find((x) => x.id === gid);
    if (!base) throw new Error(`shop/i18n/${lang}.yaml: junbi の "${gid}" が junbi.yaml に無い`);
    for (const iid of Object.keys(g.items)) if (!base.items.some((i) => i.id === iid)) throw new Error(`shop/i18n/${lang}.yaml: junbi の "${gid}.${iid}" が junbi.yaml に無い`);
  }
  return f.groups.map((g) => {
    const o = tr.junbi[g.id];
    return {
      ...g,
      title: o?.title ?? g.title,
      lead: g.lead ? (o?.lead ?? g.lead) : g.lead,
      items: g.items.map((i) => ({ ...i, name: o?.items[i.id]?.name ?? i.name, why: o?.items[i.id]?.why ?? i.why })),
    };
  });
}
