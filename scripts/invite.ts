// 招待コード（lib/access.ts・supabase/migrations/0016_invite_codes.sql）を作る・見る・止める。
//   pnpm invite new --kind=company --label="○○株式会社" --max=300 --until=2027-12-31
//   pnpm invite new --kind=invite  --label="問い合わせ 12/20" --max=2
//   pnpm invite list
//   pnpm invite set --id=ab12cd34 --until=2028-12-31 [--max=400]   … 契約を続けるとき: 同じコードのまま、期限を延ばす・上限を変える
//   pnpm invite off --id=ab12cd34        … list に出る id（先頭8文字）で止める
//   pnpm invite on  --id=ab12cd34
// 企業・団体のコードは「会社ごとに1つ＋上限と期限」（2026-12-17 運営者の決定）。だから company は --max と --until が要る。
//   目安: 上限＝社員のおおよその人数、期限＝契約の終わる日。コードが社外に出たら、new で作り直してから off で古いほうを止める。
// コードは作ったときに1回だけ出る（DBにはハッシュしか残らない）。出たコードを、相手にそのまま渡す。
// kind: company = 企業・団体（社員みんなで同じコード）／ invite = 個別の招待。max は使える端末の数の上限、until はその日まで。

import { randomInt } from "node:crypto";
import { Client } from "pg";
import { normalizeCode } from "../lib/access";
import { codeHash } from "../lib/access-server";

// 読みまちがえやすい 0・O・1・I・L は使わない
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const pick = (n: number) => Array.from({ length: n }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const arg = (name: string) => (process.argv.find((a) => a.startsWith(`--${name}=`)) ?? "").split("=").slice(1).join("=") || null;
const pad = (s: string, n: number) => s + " ".repeat(Math.max(1, n - [...s].reduce((w, c) => w + (c.charCodeAt(0) > 255 ? 2 : 1), 0)));

/** 上限は1以上の整数、期限は今日（日本時間）から先の、実在する日付 */
function checkLimits(max: string | null, until: string | null) {
  if (max != null && !(Number.isInteger(Number(max)) && Number(max) > 0)) throw new Error("--max は1以上の整数で。");
  if (until == null) return;
  const d = new Date(`${until}T00:00:00Z`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(until) || Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== until) throw new Error("--until は 2027-12-31 の形で（実在する日付）。");
  const today = new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
  if (until < today) throw new Error(`--until が過ぎた日付です（今日は ${today}）。`);
}

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL が未設定です（.env.example を参照）。");
  const cmd = process.argv[2];
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    if (cmd === "new") {
      const kind = arg("kind");
      const label = arg("label");
      const max = arg("max");
      const until = arg("until");
      if (kind !== "company" && kind !== "invite") throw new Error("--kind=company か --kind=invite を付けてください。");
      if (!label) throw new Error('--label="会社の名前など" を付けてください（運営者のメモ。画面には出ません）。');
      checkLimits(max, until);
      if (kind === "company" && (max == null || until == null)) throw new Error("企業・団体のコードには、--max=（端末の数の上限）と --until=（契約の終わる日）の両方を付けてください。");
      const shown = `TSG-${pick(4)}-${pick(4)}`;
      await client.query("insert into invite_codes (code_hash, kind, label, max_uses, expires_on) values ($1, $2, $3, $4, $5)", [codeHash(normalizeCode(shown)), kind, label, max ? Number(max) : null, until]);
      console.log(`招待コードを作りました（この画面にしか出ません。控えてください）\n\n  ${shown}\n\n  種類: ${kind === "company" ? "企業・団体" : "個別の招待"}／メモ: ${label}／上限: ${max ?? "なし"}／期限: ${until ?? "なし"}`);
    } else if (cmd === "list") {
      const { rows } = await client.query("select left(code_hash, 8) as id, kind, label, uses, max_uses, expires_on::text, disabled, (created_at at time zone 'Asia/Tokyo')::date::text as created from invite_codes order by created_at desc");
      if (rows.length === 0) return console.log("招待コードは、まだありません。");
      console.log(`${pad("id", 10)}${pad("種類", 10)}${pad("使い始めた端末", 16)}${pad("期限", 12)}${pad("状態", 8)}${pad("作った日", 12)}メモ`);
      for (const r of rows) console.log(`${pad(r.id, 10)}${pad(r.kind === "company" ? "企業" : "個別", 10)}${pad(`${r.uses}${r.max_uses != null ? ` / ${r.max_uses}` : ""}`, 16)}${pad(r.expires_on ?? "なし", 12)}${pad(r.disabled ? "停止" : "有効", 8)}${pad(r.created, 12)}${r.label}`);
    } else if (cmd === "set") {
      const id = arg("id");
      const max = arg("max");
      const until = arg("until");
      if (!id || !/^[0-9a-f]{8}$/.test(id)) throw new Error("--id=（pnpm invite list に出る8文字）を付けてください。");
      if (max == null && until == null) throw new Error("--max= か --until= の、変えるほうを付けてください。");
      checkLimits(max, until);
      const { rowCount, rows } = await client.query(
        "update invite_codes set max_uses = coalesce($2, max_uses), expires_on = coalesce($3::date, expires_on) where left(code_hash, 8) = $1 returning label, uses, max_uses, expires_on::text",
        [id, max ? Number(max) : null, until],
      );
      if (!rowCount) console.log("その id のコードはありません。");
      for (const r of rows) console.log(`${r.label} を変えました。使い始めた端末: ${r.uses}${r.max_uses != null ? ` / ${r.max_uses}` : ""}／期限: ${r.expires_on ?? "なし"}`);
    } else if (cmd === "off" || cmd === "on") {
      const id = arg("id");
      if (!id || !/^[0-9a-f]{8}$/.test(id)) throw new Error("--id=（pnpm invite list に出る8文字）を付けてください。");
      const { rowCount, rows } = await client.query("update invite_codes set disabled = $2 where left(code_hash, 8) = $1 returning label", [id, cmd === "off"]);
      console.log(rowCount ? `${rows.map((r) => r.label).join("、")} を${cmd === "off" ? "止めました" : "有効にしました"}。` : "その id のコードはありません。");
    } else {
      console.log('使い方: pnpm invite new --kind=company --label="○○株式会社" --max=300 --until=2027-12-31 ／ pnpm invite list ／ pnpm invite set --id=ab12cd34 --until=2028-12-31 ／ pnpm invite off --id=ab12cd34');
    }
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
