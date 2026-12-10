import { NextResponse } from "next/server";
import { localizeRules } from "@/lib/data-i18n";
import { isLang } from "@/lib/i18n";
import { getRulesFor } from "@/lib/rules";

// GET /api/rules?region=13112 … その市区町村に適用される regions / documents / steps。個人情報は受け取らない。
export async function GET(request: Request) {
  const region = new URL(request.url).searchParams.get("region") ?? "";
  if (!/^\d{5}$/.test(region)) return NextResponse.json({ error: "region は5桁のコード" }, { status: 400 });
  const raw = new URL(request.url).searchParams.get("lang");
  // lang: 画面の言語。行は日本語のまま、訳を tr に添える（lib/data-i18n.ts）
  return NextResponse.json(localizeRules(await getRulesFor(region), isLang(raw) ? raw : "ja"));
}
