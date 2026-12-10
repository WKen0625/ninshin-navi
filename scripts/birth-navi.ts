// 出産なび（厚労省）の公開JSONから、市区町村コードごとの分娩施設を表示する。データファイルは書き換えない。
// 使い方: pnpm tsx scripts/birth-navi.ts 13112 [--json]
//   14100 のような政令市コードは、14101〜14118 の各区をまとめて引く。
// 仕様メモ: docs/research/birth-navi-api.md

const BASE = "https://birth-navi.mhlw.go.jp";
const PERIOD = "2025年4月〜2025年9月"; // 出産なびの費用欄の注記（FacilityDetail の固定文言）。変わったら画面で確かめて直す。
const AS_OF = "2025-09-30";

type Json = Record<string, any>;

const TYPE: Record<number, string> = { 1: "病院", 2: "有床診療所", 3: "無床診療所", 4: "有床助産所", 5: "無床助産所" };

function wardCodes(code: string): string[] {
  if (!/^\d{5}$/.test(code)) throw new Error("市区町村コードは5桁で指定する（例: 13112）");
  if (code === "14100") return Array.from({ length: 18 }, (_, i) => String(14101 + i)); // 横浜市18区
  return [code];
}

async function fetchMunicipality(code: string): Promise<Json[]> {
  const out: Json[] = [];
  for (let page = 1; ; page++) {
    const res = await fetch(`${BASE}/api/facilities/area_search.json`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ facilityMunicipalityCodes: [code], hasDelivery: "true", page: String(page) }) // page は文字列で渡す（数値だと無視されて1頁目が返る）,
    });
    if (!res.ok) throw new Error(`${code}: HTTP ${res.status}`);
    const fs = (await res.json()).facilitySearch as Json;
    out.push(...fs.facilities);
    if (page >= (fs.pagination?.totalPages ?? 1)) break;
  }
  return out;
}

function toRow(f: Json) {
  const pd: Json = f.painlessDelivery ?? {};
  const pol = pd.painlessDeliveryPolicy;
  // 1=希望による無痛分娩可能 / 2=医学的適応のみ / その他=ー（未回答）。YAMLでは 1 だけ true、他は null。
  const has_epidural = pol === 1 ? true : null;
  // availabilityHour: 1=24時間対応可能 / 2=24時間は対応していない / その他=ー。無痛ありのときだけ読む。
  const epidural_24h = pol === 1 ? (pd.availabilityHour === 1 ? true : pd.availabilityHour === 2 ? false : null) : null;
  const dc: Json | undefined = f.deliveryCost && f.deliveryCost.totalCostAverage != null ? f.deliveryCost : undefined;
  const hd: Json = f.hospitalizationDay ?? {};
  const n = (v: unknown) => (v == null || v === "" ? null : Number(v));
  return {
    id: f.id,
    url: `${BASE}/facilities/${f.id}`,
    name: f.name,
    address: f.address,
    lat: n(f.latitude),
    lng: n(f.longitude),
    facility_type: TYPE[f.type] ?? `type${f.type}`,
    has_epidural,
    epidural_24h,
    painless_policy_raw: pol ?? null,
    website_url: (f.externalSites ?? []).find((s: Json) => s.type === 1)?.url ?? null,
    updated: f.lastModifiedAt ?? null,
    costs: dc && {
      as_of: AS_OF,
      period: PERIOD,
      total_avg_yen: dc.totalCostAverage,
      total_median_yen: dc.totalCostMedian,
      basic_avg_yen: dc.deliveryCostAverage,
      basic_median_yen: dc.deliveryCostMedian,
      room_diff_avg_yen: dc.roomDifferenceAverage,
      room_diff_median_yen: dc.roomDifferenceMedian,
      stay_days_avg: n(hd.hospitalizationDaysAverage),
      stay_days_median: n(hd.hospitalizationDaysMedian),
    },
  };
}

async function main() {
  const args = process.argv.slice(2);
  const code = args.find((a) => /^\d{5}$/.test(a));
  if (!code) {
    console.error("usage: tsx scripts/birth-navi.ts <5桁の市区町村コード> [--json]");
    process.exit(2);
  }
  const rows = new Map<number, ReturnType<typeof toRow>>();
  for (const c of wardCodes(code)) {
    for (const f of await fetchMunicipality(c)) rows.set(f.id, toRow(f));
    await new Promise((r) => setTimeout(r, 300)); // 礼儀として間隔を空ける
  }
  const list = [...rows.values()];
  if (args.includes("--json")) {
    console.log(JSON.stringify(list, null, 2));
    return;
  }
  console.log(`# ${code}: ${list.length} 施設（出産なび, 分娩取扱あり）`);
  for (const r of list) {
    console.log(`\n${r.name}  [${r.facility_type}]  ${r.url}`);
    console.log(`  住所: ${r.address}`);
    console.log(`  lat/lng: ${r.lat}, ${r.lng}`);
    console.log(`  has_epidural: ${r.has_epidural}  epidural_24h: ${r.epidural_24h}  (policy=${r.painless_policy_raw})`);
    const c = r.costs;
    console.log(
      c
        ? `  費用 ${c.as_of} ${c.period}: total ${c.total_avg_yen}/${c.total_median_yen}  basic ${c.basic_avg_yen}/${c.basic_median_yen}  room_diff ${c.room_diff_avg_yen}/${c.room_diff_median_yen}  stay ${c.stay_days_avg}/${c.stay_days_median}（平均/中央値）`
        : "  費用: 出産なびに掲載なし",
    );
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
