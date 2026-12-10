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
/**
 * 横浜市の18区（公開ページ /yokohama/<区> 。2026-12-10 運営者の指示「横浜市の区ごとのページも作って」）。
 * 手続きは市で同じ（データは横浜市 14100 の1つ）。区ごとに違うのは窓口（data の contacts の id が yokohama.c_<slug>）と、区内のお産ができる施設。
 * code は全国地方公共団体コード（区）。名前の訳: 英語はヘボン式、中国語は簡体字、韓国語・ロシア語は音写
 */
export const YOKOHAMA_WARDS: (Ward & { names: Record<"en" | "zh" | "ko" | "ru", string> })[] = [
  { code: "14101", slug: "tsurumi", name: "鶴見区", names: { en: "Tsurumi", zh: "鹤见区", ko: "쓰루미구", ru: "Цуруми" } },
  { code: "14102", slug: "kanagawa", name: "神奈川区", names: { en: "Kanagawa", zh: "神奈川区", ko: "가나가와구", ru: "Канагава" } },
  { code: "14103", slug: "nishi", name: "西区", names: { en: "Nishi", zh: "西区", ko: "니시구", ru: "Ниси" } },
  { code: "14104", slug: "naka", name: "中区", names: { en: "Naka", zh: "中区", ko: "나카구", ru: "Нака" } },
  { code: "14105", slug: "minami", name: "南区", names: { en: "Minami", zh: "南区", ko: "미나미구", ru: "Минами" } },
  { code: "14106", slug: "hodogaya", name: "保土ケ谷区", names: { en: "Hodogaya", zh: "保土谷区", ko: "호도가야구", ru: "Ходогая" } },
  { code: "14107", slug: "isogo", name: "磯子区", names: { en: "Isogo", zh: "矶子区", ko: "이소고구", ru: "Исого" } },
  { code: "14108", slug: "kanazawa", name: "金沢区", names: { en: "Kanazawa", zh: "金泽区", ko: "가나자와구", ru: "Канадзава" } },
  { code: "14109", slug: "kohoku", name: "港北区", names: { en: "Kohoku", zh: "港北区", ko: "고호쿠구", ru: "Кохоку" } },
  { code: "14110", slug: "totsuka", name: "戸塚区", names: { en: "Totsuka", zh: "户冢区", ko: "도쓰카구", ru: "Тоцука" } },
  { code: "14111", slug: "konan", name: "港南区", names: { en: "Konan", zh: "港南区", ko: "고난구", ru: "Конан" } },
  { code: "14112", slug: "asahi", name: "旭区", names: { en: "Asahi", zh: "旭区", ko: "아사히구", ru: "Асахи" } },
  { code: "14113", slug: "midori", name: "緑区", names: { en: "Midori", zh: "绿区", ko: "미도리구", ru: "Мидори" } },
  { code: "14114", slug: "seya", name: "瀬谷区", names: { en: "Seya", zh: "濑谷区", ko: "세야구", ru: "Сэя" } },
  { code: "14115", slug: "sakae", name: "栄区", names: { en: "Sakae", zh: "荣区", ko: "사카에구", ru: "Сакаэ" } },
  { code: "14116", slug: "izumi", name: "泉区", names: { en: "Izumi", zh: "泉区", ko: "이즈미구", ru: "Идзуми" } },
  { code: "14117", slug: "aoba", name: "青葉区", names: { en: "Aoba", zh: "青叶区", ko: "아오바구", ru: "Аоба" } },
  { code: "14118", slug: "tsuzuki", name: "都筑区", names: { en: "Tsuzuki", zh: "都筑区", ko: "쓰즈키구", ru: "Цудзуки" } },
];
export const yokohamaWardBySlug = (slug: string) => YOKOHAMA_WARDS.find((w) => w.slug === slug) ?? null;

/** 選べる地域ぜんぶ（23区＋市）。data/service-area.yaml と同じ並び */
export const AREAS: Ward[] = [...WARDS, ...CITIES];

/** 区・市の名前を、その言語で。日本語は「港区」「横浜市」。分からないコードは null */
export function wardNameIn(code: string, lang: "ja" | "en" | "zh" | "ko" | "ru"): string | null {
  const city = CITIES.find((c) => c.code === code) ?? YOKOHAMA_WARDS.find((c) => c.code === code);
  if (city) return lang === "ja" ? city.name : city.names[lang];
  const i = WARDS.findIndex((w) => w.code === code);
  if (i < 0) return null;
  return lang === "ja" ? WARDS[i].name : WARD_NAMES[lang][i] ?? null;
}

export const wardBySlug = (slug: string) => WARDS.find((w) => w.slug === slug) ?? null;
export const wardByCode = (code: string) => WARDS.find((w) => w.code === code) ?? null;
