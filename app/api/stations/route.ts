import { NextResponse } from "next/server";
import { isLang } from "@/lib/i18n";
import { getStations } from "@/lib/stations";

// GET /api/stations … 東京23区のあたりの駅の位置表（施設ごとの「最寄り駅の目安」を端末の中で計算するため）
export async function GET(request: Request) {
  const raw = new URL(request.url).searchParams.get("lang");
  return NextResponse.json(getStations(isLang(raw) ? raw : "ja"), { headers: { "cache-control": "public, max-age=86400, s-maxage=604800" } });
}
