import { a8Kind } from "@/lib/a8";
import { rakutenAffiliateUrl, rakutenSearchUrl, withAffiliate } from "@/lib/affiliate";
import type { Lang } from "@/lib/i18n";
import { ILLUST_LABELS, isIllustKind, type IllustKind } from "@/lib/illust";
import { jaT, localeOf, type T } from "@/lib/ui-i18n";
import { ProductIllust } from "./ProductIllust";

export type OfferPhoto = { src: string; href: string; alt: string };
export type Offer = {
  id: string;
  item: string;
  name: string;
  asin?: string | null;
  rakuten_keyword?: string | null;
  a8_html?: string | null;
  official_url?: string | null;
  note?: string | null;
  illust?: string | null;
  specs?: Record<string, string> | null;
  photo?: OfferPhoto | null;
  checked_at: string;
  /** 絵の種類の名前の訳（外国語のページ。lib/products.ts が content/shop/i18n から入れる）。無ければ lib/illust.ts の日本語 */
  illust_label?: string | null;
};

export const REL_SPONSORED = "sponsored nofollow noopener noreferrer";

export const amazonHref = (asin: string) => withAffiliate(`https://www.amazon.co.jp/dp/${asin}`);
export const rakutenHref = (keyword: string) => rakutenAffiliateUrl(rakutenSearchUrl(keyword));
export const illustOf = (o: Offer): IllustKind => (o.illust && isIllustKind(o.illust) ? o.illust : "bag");
/** 絵の種類の名前（content/shop/i18n の訳があればそれ、無ければ t(ILLUST_LABELS[…])） */
export const illustLabelOf = (o: Offer, t: T = jaT): string => o.illust_label ?? t(ILLUST_LABELS[illustOf(o)]);

/** 確かめた年月（"2026-10-31"）。日本語は「2026年10月」、ほかはその言語の書き方 */
export function checkedMonth(lang: Lang, iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  if (lang === "ja") return `${y}年${m}月`;
  return new Intl.DateTimeFormat(localeOf(lang), { timeZone: "Asia/Tokyo", year: "numeric", month: "long" }).format(new Date(Date.UTC(y, m - 1, 15)));
}

/** 文を並べる（日本語・中国語は続けて、ほかは空白を入れる） */
export const joinSentences = (lang: Lang, parts: string[]) => parts.filter(Boolean).join(lang === "ja" || lang === "zh" ? "" : " ");

/**
 * 商品の画像。写真（楽天の公式APIで取った画像。その商品へのリンクつき）があれば写真、無ければ種類の絵。
 * Amazon の商品ページの画像はコピーしない（Amazon の規約。画像は公式API経由だけ）。
 */
export function OfferImage({ offer, size = "size-24", t = jaT }: { offer: Offer; size?: string; t?: T }) {
  if (offer.photo) {
    return (
      <a href={offer.photo.href} target="_blank" rel={REL_SPONSORED} className={`grid ${size} shrink-0 place-items-center overflow-hidden rounded-2xl border border-slate-200 bg-white`}>
        {/* 外部の画像（楽天の画像サーバー）。next/image の最適化は通さない */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={offer.photo.src} alt={offer.photo.alt} width={128} height={128} loading="lazy" decoding="async" className="size-full object-contain" />
      </a>
    );
  }
  return (
    <span className="relative">
      <ProductIllust kind={illustOf(offer)} size={size} />
      <span className="sr-only">{t("{label}の絵", { label: illustLabelOf(offer, t) })}</span>
    </span>
  );
}

/** Amazon・楽天市場（・公式サイト）のボタン。価格は出さない（Amazon の規約） */
export function OfferButtons({ offer, stacked = false, t = jaT }: { offer: Offer; stacked?: boolean; t?: T }) {
  const a8 = offer.a8_html ? a8Kind(offer.a8_html) : null;
  if (!offer.asin && !offer.rakuten_keyword && (a8 || !offer.official_url)) return null;
  return (
    <div className={stacked ? "grid gap-2" : "grid gap-2 sm:grid-cols-2"}>
      {offer.asin ? (
        <a href={amazonHref(offer.asin)} target="_blank" rel={REL_SPONSORED} className="btn min-h-12 border-2 border-amber-500 bg-amber-400 px-3 text-base font-bold whitespace-nowrap text-amber-950 hover:bg-amber-300">
          {t("Amazonで見る")}
        </a>
      ) : null}
      {offer.rakuten_keyword ? (
        <a href={offer.photo?.href ?? rakutenHref(offer.rakuten_keyword)} target="_blank" rel={REL_SPONSORED} className="btn min-h-12 border-2 border-slate-700 bg-white px-3 text-base font-bold whitespace-nowrap text-slate-900 hover:bg-slate-50">
          {t("楽天市場で見る")}
        </a>
      ) : null}
      {!a8 && offer.official_url ? (
        <a href={offer.official_url} target="_blank" rel="noopener noreferrer" className="btn min-h-12 border-2 border-indigo-300 bg-indigo-50 px-3 text-base whitespace-nowrap text-indigo-900 hover:bg-indigo-100 sm:col-span-2">
          {t("公式サイトで見る")}
        </a>
      ) : null}
    </div>
  );
}

/**
 * 商品ボックス（コラム・出産準備リスト）。画像・品目と商品名・事実・Amazon と楽天市場（・提携先）へのボタン。
 * 価格は出さない（Amazon の規約）。「例」はおすすめ順ではないと添える。小さな PR の印つき。
 */
export function OfferCard({ offer, compact = false, id, t = jaT, lang = "ja" }: { offer: Offer; compact?: boolean; /** ページ内の行き先（コラムの「この記事に出てくるもの」から飛ぶ） */ id?: string; /** 画面の文言の訳（サーバーは getT(lang)、画面の部品は useT()）。渡さなければ日本語 */ t?: T; lang?: Lang }) {
  const date = checkedMonth(lang, offer.checked_at);
  // 紹介料が発生するリンクがあるときだけ PR の印を付ける（公式サイトへの普通のリンクだけなら広告ではない）
  const sponsored = Boolean(offer.asin || offer.rakuten_keyword || offer.a8_html);
  // A8 の広告コードは改変できないので、形を確かめたうえでそのまま出す（lib/a8.ts）
  const a8 = offer.a8_html ? a8Kind(offer.a8_html) : null;
  const isService = !offer.asin && !offer.rakuten_keyword;
  return (
    // data-offer: 商品の名前はメーカーの表記のまま出す（英字の名前がある）。言語の混ざりを調べる道具（scripts/lang-check.cjs）が、ここの英字を数えないための印
    <aside id={id} data-offer="" className={`relative scroll-mt-4 space-y-3 rounded-2xl border border-slate-200 bg-white ${compact ? "p-3" : "p-4"}`} aria-label={t("{item}の例", { item: offer.item })}>
      {/* 絵の横には短い種類の名前だけ。商品名と説明は絵の下に、枠の幅いっぱいで（絵の横に置くと細くなって縦長になる） */}
      <div className="flex items-center gap-3">
        {/* A8 のバナーがあるサービスは、バナー自体が画像なので絵は出さない */}
        {a8 === "banner" ? null : <OfferImage offer={offer} size={compact ? "size-16" : "size-20"} t={t} />}
        <p className="min-w-0 flex-1 text-sm leading-snug text-slate-600">
          {sponsored ? <span className="mr-2 rounded border border-slate-300 px-1 text-xs font-bold tracking-wide text-slate-500">PR</span> : null}
          {isService ? offer.item : t("{item}の例", { item: offer.item })}
        </p>
      </div>
      <p className="text-lg leading-snug font-bold text-ink">{offer.name}</p>
      {offer.note ? <p className="text-base leading-relaxed text-slate-700">{offer.note}</p> : null}
      <OfferButtons offer={offer} t={t} />
      {/* A8 の広告コード（バナー＋1×1の計測画像、またはテキスト＋計測画像）。A8 の規約で改変できないので、受け取ったHTMLのまま */}
      {a8 && offer.a8_html ? <div className={a8 === "banner" ? "a8-banner" : "a8-text"} dangerouslySetInnerHTML={{ __html: offer.a8_html.trim() }} /> : null}
      {!compact ? (
        <p className="text-sm text-slate-500">
          {isService
            ? t("{date}に公式ページで確かめた内容です。条件は変わることがあるので、申し込む前に公式サイトで確かめてください。", { date })
            : joinSentences(lang, [
                t("{date}に、評価の件数が多く価格が中ほどのものから選んだ例です（順位ではありません）。", { date }),
                offer.photo ? t("写真は楽天市場の商品ページのものです。") : t("絵は種類のイメージです。"),
                t("価格と在庫はリンク先で確かめてください。"),
              ])}
        </p>
      ) : null}
    </aside>
  );
}
