// 東京23区の英字の名前（公開ページ /tokyo/<slug> の URL）。区のコードと1対1。
// 英字は区のデータファイルの id の頭（minato.s03 の minato）と同じにしている（tests/public.test.ts で照合）。

export type Ward = { code: string; slug: string; name: string };

export const WARDS: Ward[] = [
  { code: "13101", slug: "chiyoda", name: "千代田区" },
  { code: "13102", slug: "chuo", name: "中央区" },
  { code: "13103", slug: "minato", name: "港区" },
  { code: "13104", slug: "shinjuku", name: "新宿区" },
  { code: "13105", slug: "bunkyo", name: "文京区" },
  { code: "13106", slug: "taito", name: "台東区" },
  { code: "13107", slug: "sumida", name: "墨田区" },
  { code: "13108", slug: "koto", name: "江東区" },
  { code: "13109", slug: "shinagawa", name: "品川区" },
  { code: "13110", slug: "meguro", name: "目黒区" },
  { code: "13111", slug: "ota", name: "大田区" },
  { code: "13112", slug: "setagaya", name: "世田谷区" },
  { code: "13113", slug: "shibuya", name: "渋谷区" },
  { code: "13114", slug: "nakano", name: "中野区" },
  { code: "13115", slug: "suginami", name: "杉並区" },
  { code: "13116", slug: "toshima", name: "豊島区" },
  { code: "13117", slug: "kita", name: "北区" },
  { code: "13118", slug: "arakawa", name: "荒川区" },
  { code: "13119", slug: "itabashi", name: "板橋区" },
  { code: "13120", slug: "nerima", name: "練馬区" },
  { code: "13121", slug: "adachi", name: "足立区" },
  { code: "13122", slug: "katsushika", name: "葛飾区" },
  { code: "13123", slug: "edogawa", name: "江戸川区" },
];

/**
 * 区の名前（英語・中国語・韓国語・ロシア語）。外国語のページの区の名前（公開ページ・トップ・相談の受付）と、外国語の相談のメールのひな形に使う（lib/request-service.ts）。
 * 英語はヘボン式（長音の記号なし）、中国語は簡体字、韓国語は外来語表記法、ロシア語はポリワーノフ式。並びは WARDS と同じ（tests/i18n.test.ts）
 */
const WARD_NAMES: Record<"en" | "zh" | "ko" | "ru", string[]> = {
  en: ["Chiyoda", "Chuo", "Minato", "Shinjuku", "Bunkyo", "Taito", "Sumida", "Koto", "Shinagawa", "Meguro", "Ota", "Setagaya", "Shibuya", "Nakano", "Suginami", "Toshima", "Kita", "Arakawa", "Itabashi", "Nerima", "Adachi", "Katsushika", "Edogawa"],
  zh: ["千代田区", "中央区", "港区", "新宿区", "文京区", "台东区", "墨田区", "江东区", "品川区", "目黑区", "大田区", "世田谷区", "涩谷区", "中野区", "杉并区", "丰岛区", "北区", "荒川区", "板桥区", "练马区", "足立区", "葛饰区", "江户川区"],
  ko: ["지요다구", "주오구", "미나토구", "신주쿠구", "분쿄구", "다이토구", "스미다구", "고토구", "시나가와구", "메구로구", "오타구", "세타가야구", "시부야구", "나카노구", "스기나미구", "도시마구", "기타구", "아라카와구", "이타바시구", "네리마구", "아다치구", "가쓰시카구", "에도가와구"],
  ru: ["Тиёда", "Тюо", "Минато", "Синдзюку", "Бункё", "Тайто", "Сумида", "Кото", "Синагава", "Мэгуро", "Ота", "Сэтагая", "Сибуя", "Накано", "Сугинами", "Тосима", "Кита", "Аракава", "Итабаси", "Нэрима", "Адати", "Кацусика", "Эдогава"],
};
/**
 * 23区のほかに選べる市（data/service-area.yaml）。2026-12-10 運営者の指示「横浜市もお願いします」。
 * Navi（入力・今週やること・病院・お金・助成）で使える。公開ページ（/tokyo/…）は東京23区だけ。
 */
export const CITIES: (Ward & { names: Record<"en" | "zh" | "ko" | "ru", string> })[] = [
  { code: "14100", slug: "yokohama", name: "横浜市", names: { en: "Yokohama", zh: "横滨市", ko: "요코하마시", ru: "Иокогама" } },
];
/** 選べる地域ぜんぶ（23区＋市）。data/service-area.yaml と同じ並び */
export const AREAS: Ward[] = [...WARDS, ...CITIES];

/** 区・市の名前を、その言語で。日本語は「港区」「横浜市」。分からないコードは null */
export function wardNameIn(code: string, lang: "ja" | "en" | "zh" | "ko" | "ru"): string | null {
  const city = CITIES.find((c) => c.code === code);
  if (city) return lang === "ja" ? city.name : city.names[lang];
  const i = WARDS.findIndex((w) => w.code === code);
  if (i < 0) return null;
  return lang === "ja" ? WARDS[i].name : WARD_NAMES[lang][i] ?? null;
}

export const wardBySlug = (slug: string) => WARDS.find((w) => w.slug === slug) ?? null;
export const wardByCode = (code: string) => WARDS.find((w) => w.code === code) ?? null;
