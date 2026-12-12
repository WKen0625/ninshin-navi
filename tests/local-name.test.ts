import { describe, expect, it } from "vitest";
import { localName } from "@/lib/public-meta";

describe("区の呼び名を、検索結果の題名に入れる", () => {
  it("短い呼び名を取り出す", () => {
    expect(localName("かんがるー面接を受ける（妊娠20週以降）")).toBe("かんがるー面接");
    expect(localName("ままぱぱ面談（妊婦の全数面談）を受ける")).toBe("ままぱぱ面談");
    expect(localName("出産応援給付金を申請する")).toBe("出産応援給付金");
  });

  it("長い題名や、文になっている題名からは取り出さない", () => {
    expect(localName("妊娠届を出し、母子健康手帳と「母と子の保健バッグ」を受け取る")).toBeNull();
    expect(localName("（千代田区の国民健康保険の人）産前産後期間の国民健康保険料の免除を届け出る")).toBeNull();
  });
});
