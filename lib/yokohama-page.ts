// 横浜市の公開ページ（/yokohama・/yokohama/<区>）で使う、区ごとの窓口と施設の取り出し
import type { Contact } from "./next-actions";
import type { PublicFacility } from "./public-model";
import type { Ward } from "./wards";

/** 区の窓口（data の contacts の id が yokohama.c_<区の英字>） */
export const wardContactOf = (contacts: Contact[], w: Ward) => contacts.find((c) => c.id === `yokohama.c_${w.slug}`) ?? null;

/** 市全体の窓口（区ごとの窓口と「住んでいる区の…」の行を除く） */
export const cityContactsOf = (contacts: Contact[], wardSlugs: string[]) =>
  contacts.filter((c) => c.region_code === "14100" && c.id !== "yokohama.c_kodomo_katei" && !wardSlugs.some((s) => c.id === `yokohama.c_${s}`));

/** 区内のお産ができる施設（出産なびの住所で分ける。「港南区」を「南区」と取り違えないよう、区の名前の前は「横浜市」「県」か先頭だけ） */
export const facilitiesIn = (facilities: PublicFacility[], w: Ward) =>
  facilities.filter((f) => f.region_code === "14100" && new RegExp(`(^|横浜市|県)${w.name}`).test(f.address ?? ""));
