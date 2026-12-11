// ブラウザに渡す Cache-Control を、Vercel で出していたものにそろえる。
// Next.js は作り置きのページに「s-maxage=…, stale-while-revalidate=30日」を付ける。これは配信側（CDN）への指示で、
// Vercel は読んだあとで取り除くが、Cloudflare Workers はそのままブラウザに渡す。するとブラウザが stale-while-revalidate を守り、
// サイトの中を移動したときに古い中身（古い期限・金額）を最長30日出してしまう（2026-12-11 に手元で確認）。
const FRESH = "public, max-age=0, must-revalidate";

/** s-maxage と stale-while-revalidate を除く。残りにブラウザ向けの期限が無ければ「毎回確かめる」にする */
export function browserCacheControl(value) {
  if (value == null) return FRESH;
  const parts = value.split(",").map((p) => p.trim()).filter(Boolean);
  const kept = parts.filter((p) => !/^(s-maxage|stale-while-revalidate|stale-if-error)\b/i.test(p));
  if (kept.length === parts.length) return value;
  return kept.some((p) => /^(max-age|no-store|no-cache|private)\b/i.test(p)) ? kept.join(", ") : FRESH;
}

export function withBrowserCache(res) {
  const value = browserCacheControl(res.headers.get("cache-control"));
  if (value === res.headers.get("cache-control")) return res;
  const out = new Response(res.body, res);
  out.headers.set("cache-control", value);
  return out;
}
