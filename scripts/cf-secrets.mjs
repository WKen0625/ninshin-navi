// Cloudflare の Worker に秘密の値をまとめて送る（運営者が自分のターミナルで動かす。値は画面に出さない）。
//   1. npx wrangler login（最初の1回だけ）
//   2. node scripts/cf-secrets.mjs
// .env.local にある値はそこから取り、無い値だけ聞く。何も入れずに Enter を押すと、その値は送らない。
// DATABASE_URL は pnpm seed 専用で、サイトは使わないので送らない。
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";

const FROM_FILE = ["NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY", "REPORTER_HASH_SECRET", "NOTIFY_LINK_SECRET", "CRON_SECRET"];
const ASK = [
  { name: "RESEND_API_KEY", label: "Resend の鍵（re_ で始まる）", hidden: true, ok: (v) => v.startsWith("re_") },
  { name: "ANTHROPIC_API_KEY", label: "Anthropic の鍵（sk-ant- で始まる）", hidden: true, ok: (v) => v.startsWith("sk-ant-") },
  { name: "MAIL_FROM", label: "通知メールの差出人（例: Tsugiraku <xxx@tsugiraku.jp>）", hidden: false, ok: (v) => v.includes("@") },
  { name: "ADMIN_EMAIL", label: "変更チェックの結果を受け取るアドレス", hidden: false, ok: (v) => v.includes("@") },
];

const env = {};
for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
  const m = line.match(/^\s*(?:export\s+)?([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
  if (m) env[m[1]] = m[2].replace(/^(["'])(.*)\1$/, "$2");
}

const secrets = {};
for (const name of FROM_FILE) {
  if (env[name]) secrets[name] = env[name];
  else console.log(`.env.local に ${name} がありません（送りません）`);
}

if (!process.stdin.isTTY) {
  console.error("ターミナルで動かしてください（値を聞くため）");
  process.exit(1);
}
const echo = (on) => spawnSync("stty", [on ? "echo" : "-echo"], { stdio: "inherit" });
process.on("exit", () => echo(true));
process.on("SIGINT", () => process.exit(130));

// terminal: false にして、文字を出すかどうかを stty に任せる（readline に任せると、隠したい値も画面に出る）
const rl = createInterface({ input: process.stdin, terminal: false });
const lines = rl[Symbol.asyncIterator]();
for (const { name, label, hidden, ok } of ASK) {
  for (;;) {
    process.stdout.write(`${name}: ${label}\n  ${hidden ? "貼り付けて Enter（画面には出ません）" : ""}> `);
    if (hidden) echo(false);
    const { value, done } = await lines.next();
    if (hidden) {
      echo(true);
      process.stdout.write("\n");
    }
    if (done) process.exit(1);
    const v = value.trim();
    if (!v) {
      console.log("  → 入力なし（送りません）");
      break;
    }
    if (ok(v)) {
      secrets[name] = v;
      console.log("  → 受け取りました");
      break;
    }
    console.log("  → 形が違うようです。もう一度お願いします");
  }
}
rl.close();

console.log(`\n次の ${Object.keys(secrets).length} 個を Cloudflare に送ります（値は出しません）:\n  ${Object.keys(secrets).join("\n  ")}\n`);
if (process.argv.includes("--dry")) process.exit(0); // 試すだけ（送らない）
const r = spawnSync("npx", ["wrangler", "secret", "bulk"], { input: JSON.stringify(secrets), stdio: ["pipe", "inherit", "inherit"], cwd: new URL("..", import.meta.url) });
process.exit(r.status ?? 1);
