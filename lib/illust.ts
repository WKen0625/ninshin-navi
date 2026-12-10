// 商品の絵の種類（components/ProductIllust.tsx が描く）。products.yaml の illust はこの中から選ぶ。
// 絵は「どんな種類の物か」を伝えるためのもので、特定の商品の見た目ではない。alt にはこの名前を使う。

import { tk } from "./ui-i18n";

/** 画面では t(ILLUST_LABELS[kind]) で訳して出す */
export const ILLUST_LABELS = {
  "carrier-belt": tk("腰ベルト型の抱っこ紐"),
  "carrier-light": tk("軽い前抱きの抱っこ紐"),
  "carrier-wrap": tk("布を巻くラップ型の抱っこ紐"),
  "stroller-a": tk("両対面のベビーカー（A型）"),
  "stroller-b": tk("軽いベビーカー（B型）"),
  "car-seat": tk("チャイルドシート"),
  "milk-can": tk("液体ミルク（缶）"),
  "milk-pack": tk("液体ミルク（紙パック）"),
  nipple: tk("缶に付ける乳首のアタッチメント"),
  bottle: tk("哺乳瓶"),
  "bottle-straw": tk("ストローつきの飲みもの"),
  diaper: tk("紙おむつ"),
  wipes: tk("おしりふき"),
  "bag-roll": tk("においを閉じ込める袋"),
  bin: tk("蓋つきのゴミ箱"),
  onesie: tk("肌着"),
  cloth: tk("ガーゼのハンカチ"),
  blanket: tk("おくるみ・ケット"),
  futon: tk("布団・シーツ"),
  bath: tk("ベビーバス"),
  thermometer: tk("体温計"),
  "nail-clipper": tk("赤ちゃん用の爪切り"),
  pad: tk("産褥パッド"),
  shorts: tk("産褥ショーツ"),
  pouch: tk("母子手帳ケース"),
  bouncer: tk("バウンサー"),
  highlow: tk("ハイローチェア"),
  monitor: tk("ベビーモニター"),
  battery: tk("モバイルバッテリー"),
  cable: tk("長い充電ケーブル"),
  stamp: tk("お名前スタンプ"),
  label: tk("名前シール"),
  bank: tk("銀行口座"),
  bag: tk("商品"),
} as const;

export type IllustKind = keyof typeof ILLUST_LABELS;
export const ILLUST_KINDS = Object.keys(ILLUST_LABELS) as IllustKind[];
export const isIllustKind = (k: string): k is IllustKind => k in ILLUST_LABELS;
