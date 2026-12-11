// pnpm utm:report             … 宣伝のリンク（utm）が開かれた回数。直近30日
// pnpm utm:report --days=7    … 直近7日
// 数字は「開かれた回数」で、人数ではない（同じ人が2回開けば2回）。

import { Client } from "pg";

const pad = (s: string, n: number) => s + " ".repeat(Math.max(1, n - [...s].reduce((w, c) => w + (c.charCodeAt(0) > 255 ? 2 : 1), 0)));

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL が未設定です（.env.example を参照）。");
  const days = Number((process.argv.find((a) => a.startsWith("--days=")) ?? "").split("=")[1]) || 30;
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    const where = "where day > (now() at time zone 'Asia/Tokyo')::date - $1::int";
    const q = async (sql: string) => (await client.query(sql, [days])).rows as Record<string, string | number>[];
    const total = Number((await q(`select coalesce(sum(count),0) as n from utm_visits ${where}`))[0].n);
    console.log(`■ 宣伝のリンクが開かれた回数（直近${days}日）: ${total}回`);
    if (!total) return;
    const table = (title: string, rows: Record<string, string | number>[]) => {
      console.log(`\n▼ ${title}`);
      for (const r of rows) console.log(`  ${pad(String(r.name), 46)}${r.n}回`);
    };
    table("どこから（source / medium）", await q(`select source || ' / ' || medium as name, sum(count)::int as n from utm_visits ${where} group by 1 order by 2 desc, 1 limit 30`));
    table("どの企画（campaign / content）", await q(`select source || ' / ' || campaign || case when content <> '' then ' / ' || content else '' end as name, sum(count)::int as n from utm_visits ${where} group by 1 order by 2 desc, 1 limit 30`));
    table("最初に開いたページ", await q(`select path as name, sum(count)::int as n from utm_visits ${where} group by 1 order by 2 desc, 1 limit 15`));
    table("日ごと", await q(`select day::text as name, sum(count)::int as n from utm_visits ${where} group by 1 order by 1 desc limit 31`));
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
