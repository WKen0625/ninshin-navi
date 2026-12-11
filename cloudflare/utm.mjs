// 宣伝のリンクに付けた印（utm）ごとに、開かれた回数を数える（表は supabase/migrations/0015_utm_visits.sql）。
// Cloudflare のアクセス解析は utm を記録しないため、ここで数える。クッキーも IPアドレスも使わない。

// リンクの下見（SNSやメッセージアプリが、カードを出すために開く）と、検索などの巡回は数えない
const BOT = /bot\b|bot\/|crawl|spider|slurp|facebookexternalhit|facebookcatalog|meta-external|whatsapp\/|preview|embedly|pinterest\/|curl\/|wget|python|headless|lighthouse|monitor/i;

/** 印を短くそろえる（小文字・40文字まで）。文字・数字・ . _ - のほかは - にする */
export function tag(value) {
  return (value ?? "").normalize("NFKC").trim().toLowerCase().replace(/[^\p{L}\p{N}._-]+/gu, "-").replace(/^-+|-+$/g, "").slice(0, 40);
}

/** 数えるなら中身を、数えないなら null を返す */
export function utmHit(request, response) {
  if (request.method !== "GET" || response.status !== 200) return null;
  const url = new URL(request.url);
  const source = tag(url.searchParams.get("utm_source"));
  if (!source) return null;
  if (!(response.headers.get("content-type") ?? "").includes("text/html")) return null;
  const h = request.headers;
  // ページを開いたときだけ（サイトの中の先読みや、埋め込みは数えない）
  if (h.get("rsc") || h.get("next-router-prefetch")) return null;
  if (/prefetch|prerender/i.test(`${h.get("purpose") ?? ""} ${h.get("sec-purpose") ?? ""}`)) return null;
  const dest = h.get("sec-fetch-dest");
  if (dest && dest !== "document") return null;
  const ua = h.get("user-agent") ?? "";
  if (!ua || BOT.test(ua)) return null;
  return {
    p_source: source,
    p_medium: tag(url.searchParams.get("utm_medium")),
    p_campaign: tag(url.searchParams.get("utm_campaign")),
    p_content: tag(url.searchParams.get("utm_content")),
    // ? より後ろ（予定日などの入力が入ることがある）は残さない
    p_path: url.pathname.slice(0, 120),
  };
}

/** 数える。失敗しても、ページの表示には影響させない */
export async function recordUtm(hit, env) {
  const url = env.NEXT_PUBLIC_SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/utm_hit`, {
      method: "POST",
      headers: { apikey: key, ...(key.startsWith("eyJ") ? { authorization: `Bearer ${key}` } : {}), "content-type": "application/json" },
      body: JSON.stringify(hit),
    });
    if (!res.ok) console.error(`[utm] 数えられませんでした status=${res.status}`);
  } catch (e) {
    console.error(`[utm] 数えられませんでした ${e instanceof Error ? e.message : ""}`);
  }
}
