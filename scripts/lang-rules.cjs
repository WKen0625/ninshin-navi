// 「1ページ＝1言語」（lib/i18n.ts）の見分け方。画面を調べる道具（scripts/lang-check.cjs）と、
// 文言・記事を調べるテスト（tests/i18n.test.ts）が、同じ決まりを使う。例外の一覧は scripts/lang-allow.json。
//
// 見分け方は文字の種類:
//   日本語のページ … ハングル・キリル文字が無い。まるごと英語の文（ボタン・リンク・見出し）と、英語の単語が3つ以上つづく所が無い
//   英語のページ   … かな・漢字・ハングル・キリル文字が無い
//   中国語のページ … かな・ハングル・キリル文字が無い。英字はブランド名・固有名詞だけ
//   韓国語のページ … かな・漢字・キリル文字が無い。英字はブランド名・固有名詞だけ
//   ロシア語のページ … かな・漢字・ハングルが無い。英字はブランド名・固有名詞だけ
//   外国語のページ … 日本語の記号（・〜「」。英語・韓国語・ロシア語は 全角のかっこ・読点・句点・｜ も）が無い
// 中国語の漢字と日本語の漢字は、文字の種類では見分けられない（かなで見分ける）。
const allow = require("./lang-allow.json");

const LANGS = ["ja", "en", "zh", "ko", "ru"];
const FOREIGN = ["en", "zh", "ko", "ru"];
/** どの言語のページにも出てよい、英字の名前（小文字で比べる） */
const ALLOW = new Set(allow.latin.words);
/** 外国語の記事の中に出てよい、日本語の正式な名前（かっこ書き）。長いものから先に取り除く */
const OFFICIAL_JA = [...allow.officialJa.terms].sort((x, y) => y.length - x.length);

// 「・」（U+30FB）と長音「ー」は、かなの範囲に入っているが、「・」は記号として別に数える
const KANA = /[ぁ-ゖゝ-ゟァ-ヺー-ヿㇰ-ㇿｦ-ﾟ]+/g;
const HAN = /[㐀-鿿]+/g;
const HANGUL = /[ᄀ-ᇿ㄰-㆏가-힯]+/g;
const CYRILLIC = /[Ѐ-ӿ]+/g;
const LATIN_WORD = /[A-Za-z][A-Za-z'’\-]*[A-Za-z]|[A-Za-z]/g;
const CJK_ANY = /[぀-ヿ㐀-鿿]/;
/** 日本語の記号。中国語でも使う全角のかっこ・読点・句点・【】・｜ は、中国語では数えない */
const JA_MARKS = { en: /[・〜「」『』【】（）、。｜]/g, ru: /[・〜「」『』【】（）、。｜]/g, ko: /[・〜「」『』【】（）、。｜]/g, zh: /[・〜「」『』]/g };

/** メールアドレス・URL・ドメインの形の文字は、言語の文字として数えない */
const strip = (s) => s.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, " ").replace(/https?:\/\/\S+/g, " ").replace(/\b[a-z0-9-]+(\.[a-z0-9-]+)+\b/gi, " ");

/**
 * その言語のページ（文言）に出てはいけない文字を、1つの文から探す。見つけたものの一覧を返す（無ければ空）。
 * @param {string} text
 * @param {string} lang ja・en・zh・ko・ru
 * @param {{ product?: boolean, article?: boolean }} [o]
 *   product: 商品の名前（商品ボックスの中）。英字の検査をしない
 *   article: 記事の本文。外国語の記事では、日本語の正式な名前（OFFICIAL_JA）を数えない
 */
function foreignIn(text, lang, o = {}) {
  let t = strip(String(text ?? ""));
  const bad = [];
  const take = (re, label) => { for (const m of t.match(re) || []) bad.push(`${label}「${m}」`); };
  if (lang === "ja") {
    take(HANGUL, "ハングル");
    take(CYRILLIC, "キリル文字");
    if (!o.product) {
      const words = (t.match(LATIN_WORD) || []).filter((w) => !ALLOW.has(w.toLowerCase()));
      // 日本語の文字が1つも無い文（ボタン・リンク・見出しがまるごと英語）。大文字だけの略語（PDF・LINE）と2文字までの記号は数えない
      if (!CJK_ANY.test(t) && words.some((w) => w.length >= 3 && !/^[A-Z0-9]+$/.test(w))) bad.push(`英語だけの文「${String(text).slice(0, 60)}」`);
      else for (const run of t.match(/[A-Za-z][A-Za-z'’\-]*(?:[ ,.]+[A-Za-z][A-Za-z'’\-]*){2,}/g) || []) {
        const ws = (run.match(LATIN_WORD) || []).filter((w) => !ALLOW.has(w.toLowerCase()) && !/^[A-Z0-9]+$/.test(w));
        if (ws.length >= 3) bad.push(`英語の句「${run.slice(0, 60)}」`);
      }
    }
    return bad;
  }
  if (o.article) for (const name of OFFICIAL_JA) t = t.split(name).join(" ");
  take(JA_MARKS[lang], "日本語の記号");
  if (lang === "en") { take(KANA, "かな"); take(HAN, "漢字"); take(HANGUL, "ハングル"); take(CYRILLIC, "キリル文字"); return bad; }
  if (lang === "zh") { take(KANA, "かな"); take(HANGUL, "ハングル"); take(CYRILLIC, "キリル文字"); }
  if (lang === "ko") { take(KANA, "かな"); take(HAN, "漢字"); take(CYRILLIC, "キリル文字"); }
  if (lang === "ru") { take(KANA, "かな"); take(HAN, "漢字"); take(HANGUL, "ハングル"); }
  // 英字: ブランド名・固有名詞（ALLOW）と、大文字で始まる名前（製品・会社の名前。Ergobaby・ISOFIX など）のほかは、その言語で書く。
  // 小文字だけの英単語（"the"・"guide" など）は、訳し忘れとして数える
  if (!o.product) for (const w of t.match(LATIN_WORD) || []) if (!ALLOW.has(w.toLowerCase()) && !/^[A-Z]/.test(w)) bad.push(`英字「${w}」`);
  return bad;
}

/** URL からページの言語を決める（lib/i18n.ts の langOf と同じ決まり） */
function langOfPath(path) {
  const [p, q = ""] = path.split("?");
  const first = p.split("/")[1];
  if (FOREIGN.includes(first)) return first;
  const m = /(?:^|&)lang=([a-z]{2})(?:&|$)/.exec(q);
  return p.startsWith("/articles") && m && LANGS.includes(m[1]) ? m[1] : "ja";
}

module.exports = { LANGS, FOREIGN, foreignIn, langOfPath, strip, LATIN_WORD };
