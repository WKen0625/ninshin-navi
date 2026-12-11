import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { clientIp } from "@/lib/rate-limit";

const req = (headers: Record<string, string>) => new Request("https://www.tsugiraku.jp/api/reports", { headers });

describe("回数制限に使うIPアドレス", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("Cloudflare では、送る側が書いた x-forwarded-for ではなく cf-connecting-ip を使う", () => {
    vi.stubEnv("VERCEL", "");
    expect(clientIp(req({ "cf-connecting-ip": "203.0.113.5", "x-forwarded-for": "198.51.100.1, 203.0.113.5" }))).toBe("203.0.113.5");
  });

  it("Vercel では、送る側が書いた cf-connecting-ip を使わない", () => {
    vi.stubEnv("VERCEL", "1");
    expect(clientIp(req({ "cf-connecting-ip": "198.51.100.1", "x-forwarded-for": "203.0.113.5" }))).toBe("203.0.113.5");
  });

  it("どちらも無ければ unknown", () => {
    vi.stubEnv("VERCEL", "");
    expect(clientIp(req({}))).toBe("unknown");
  });
});
