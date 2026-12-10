import { NextResponse } from "next/server";
import { isLang } from "@/lib/i18n";
import { isSupported } from "@/lib/surveys";
import { loadSurveys } from "@/lib/surveys-server";

// GET /api/surveys … 完了チェック直後の「任意の1問」の定義（data/surveys.yaml）。段階1で扱うものだけ。
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("lang");
  return NextResponse.json(loadSurveys(isLang(raw) ? raw : "ja").filter(isSupported));
}
