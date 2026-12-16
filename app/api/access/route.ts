import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isCodeShape, normalizeCode } from "@/lib/access";
import { codeHash } from "@/lib/access-server";
import { overLimit, TOO_MANY } from "@/lib/rate-limit";

// POST /api/access … 招待コードが有効かを確かめる（lib/access.ts）。ログインなし。
// 受け取るのはコードだけ。だれが使ったかは残さない（コードごとの回数だけ。supabase/migrations/0016_invite_codes.sql）。
// first = true は、その端末で初めて入れたとき。30日ごとの確かめ直しは false（回数を増やさない）。
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as { code?: unknown; first?: unknown } | null;
  const code = typeof body?.code === "string" ? normalizeCode(body.code.slice(0, 60)) : "";
  if (!isCodeShape(code)) return NextResponse.json({ error: "コードの形が違います" }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "確かめる先が未設定" }, { status: 503 });
  const db = createClient(url, key, { auth: { persistSession: false } });
  // 当てずっぽうで試されないように、回数を制限する
  if (await overLimit(db, request, "access")) return NextResponse.json(TOO_MANY, { status: 429 });

  const { data, error } = await db.rpc("invite_redeem", { p_hash: codeHash(code), p_count: body?.first === true });
  if (error) return NextResponse.json({ error: "確かめられませんでした" }, { status: 500 });
  const row = (data as { kind: "company" | "invite"; expires_on: string | null }[] | null)?.[0];
  if (!row) return NextResponse.json({ ok: false }, { status: 404 });
  return NextResponse.json({ ok: true, kind: row.kind, until: row.expires_on });
}
