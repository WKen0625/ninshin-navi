// 招待制（2026-12-16 運営者の指示）。
// 「今週やること」は FREE 件まで、どなたでも。その先は、招待コード（企業が契約した社員向けのコード・個別の招待）を入れた端末だけ。
// 「お金の見通し」「助成金Navi」「1枚の印刷」も、招待コードを入れた端末だけ（「病院と締切」は誰でも）。
// コードの無い人には「お問い合わせください」と案内する。メールアドレスなどの登録は要らない（コードを1回入れるだけ）。
//
// ■ 守ること
// - 区ごとの手続きページ（/tokyo・/yokohama）は、いままでどおり誰でも読める。鍵をかけるのは「自分用に並べて期限を出す」部分だけ。
// - 流産・死産の手続きの画面には、鍵をかけない。
// - 鍵をかけた先に期限の近い手続きがあるときは、件数を伝え、誰でも読める区のページへ案内する（期限を知らずに過ぎることがないように）。
// - 始める前に、サイトで知らせる（利用規約 第7条「重要な影響がある変更は、実施前にお知らせ」）。startsOn を先の日付にすると、その日までは予告だけが出る。

/** startsOn: 招待制を始める日（YYYY-MM-DD、日本時間）。null のあいだは何も変わらない。2026-12-16 に開始（運営者の指示「もうはじめて良い」。予告の期間は置かなかった） */
export const ACCESS_GATE: { startsOn: string | null; freeItems: number } = { startsOn: "2026-12-16", freeItems: 2 };

export type GateStatus = "off" | "announced" | "on";
export const gateStatus = (today: string, gate: { startsOn: string | null } = ACCESS_GATE): GateStatus =>
  gate.startsOn == null ? "off" : today < gate.startsOn ? "announced" : "on";

export type AccessKind = "company" | "invite";
/** 端末に残す印。code は、ときどき有効かを確かめ直すために持つ（契約が終わったコードを止められるように） */
export type Access = { code: string; kind: AccessKind; until: string | null; checked: string };

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** 入力のゆれをそろえる: 小文字・空白・ハイフンを許す（「tsg-ab12 cd34」→「TSGAB12CD34」） */
export const normalizeCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
export const isCodeShape = (s: string) => /^[A-Z0-9]{8,24}$/.test(s);

export function parseAccess(raw: string | null): Access | null {
  try {
    const a = JSON.parse(raw ?? "null") as Partial<Access> | null;
    if (!a || typeof a.code !== "string" || !isCodeShape(a.code)) return null;
    if (a.kind !== "company" && a.kind !== "invite") return null;
    if (a.until != null && !(typeof a.until === "string" && DAY.test(a.until))) return null;
    if (typeof a.checked !== "string" || !DAY.test(a.checked)) return null;
    return { code: a.code, kind: a.kind, until: a.until ?? null, checked: a.checked };
  } catch {
    return null;
  }
}

/** 期限が切れていないか（until の日まで使える） */
export const accessValid = (a: Access | null, today: string): a is Access => a != null && (a.until == null || today <= a.until);

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000);
/**
 * 30日ごとに、コードがまだ有効かをサーバーに確かめ直す。
 * 端末に残した期限を過ぎたときも確かめる（1日に1回まで）: 契約が続いて期限が延びていれば、コードを入れ直さずにそのまま使える。
 */
export const needsRecheck = (a: Access, today: string) => daysBetween(a.checked, today) >= 30 || (a.until != null && today > a.until && a.checked < today);

/** この画面に鍵をかけるか。流産・死産の手続きにはかけない */
export const isLocked = (o: { status: GateStatus; unlocked: boolean; loss: boolean }) => o.status === "on" && !o.unlocked && !o.loss;

/** 先頭の free 件だけを出す。鍵がかかっていなければ全部 */
export function splitLocked<T>(items: T[], free: number, locked: boolean): { open: T[]; hidden: T[] } {
  if (!locked) return { open: items, hidden: [] };
  const n = Math.max(0, free);
  return { open: items.slice(0, n), hidden: items.slice(n) };
}
