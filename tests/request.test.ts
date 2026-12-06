// 「Tsugirakuチームに依頼する」（lib/request-service.ts）。
// 役所や健康保険に出す書類を、報酬を得て代わりに作れるのは有資格者だけ（行政書士法19条・社会保険労務士法27条・税理士法52条）。
// 設定をまちがえて、資格のある人の記載が無いまま「書類を作ります」と公開しないための検査。

import { describe, expect, it } from "vitest";
import { REQUEST_SERVICE, requestable, requestHref, requestMailto, requestServiceProblem } from "../lib/request-service";

describe("依頼の受付の設定", () => {
  it("いまの設定は、公開してよい形になっている", () => {
    expect(requestServiceProblem()).toBeNull();
  });
  it("書類を作る形（partner・licensed）は、資格のある人の名前と登録番号が無いと公開できない", () => {
    expect(requestServiceProblem({ enabled: true, mode: "partner", professionals: [] })).toMatch(/資格のある人/);
    expect(requestServiceProblem({ enabled: true, mode: "licensed", professionals: [] })).toMatch(/資格のある人/);
    expect(requestServiceProblem({ enabled: true, mode: "partner", professionals: [{ kind: "行政書士", name: "", registration: "" }] })).toMatch(/登録番号/);
    expect(requestServiceProblem({ enabled: true, mode: "partner", professionals: [{ kind: "行政書士", name: "例の事務所", registration: "第12345678号" }] })).toBeNull();
    // 書類を作らない形（案内だけ）は、資格のある人が無くてもよい
    expect(requestServiceProblem({ enabled: true, mode: "support_only", professionals: [] })).toBeNull();
  });
  it("いまの設定が「書類を作る形」なら、資格のある人が書いてある", () => {
    if (REQUEST_SERVICE.mode !== "support_only") expect(REQUEST_SERVICE.professionals.length).toBeGreaterThan(0);
  });
});

describe("ボタンを出す手続き", () => {
  it("書類を出す手続きに出す", () => {
    expect(requestable({ title: "産前産後期間の国民年金保険料の免除を届け出る" }, ["ward"])).toBe(true);
    expect(requestable({ title: "児童手当の認定請求書を出す" }, ["ward"])).toBe(true);
    expect(requestable({ title: "出産手当金を申請する" }, ["employer"])).toBe(true);
  });
  it("医療機関が相手の手続き・書類の無い手続きには出さない（病院の情報のそばにサービスの案内を置かない）", () => {
    expect(requestable({ title: "分娩施設を選び、電話で分娩予約する", deadline_base: "facility" }, ["facility"])).toBe(false);
    expect(requestable({ title: "出産育児一時金の「直接支払制度」の書類を分娩施設で書く" }, ["facility"])).toBe(false);
    expect(requestable({ title: "妊婦健診を受ける（受診票を毎回提出）" }, ["facility"])).toBe(false);
    expect(requestable({ title: "みなとプレママ応援事業（妊婦全員面接）を受ける" }, ["ward"])).toBe(false);
  });
});

describe("依頼のメール", () => {
  it("行き先には、手続きの id と区のコードだけを付ける（題名の文字は付けない）", () => {
    expect(requestHref("jp.s12", "13112")).toBe("/request?step=jp.s12&region=13112");
    expect(requestHref()).toBe("/request");
  });
  it("件名に手続きと区。本文のひな形に、氏名・住所・マイナンバーを書く欄を作らない（設計原則5）", () => {
    const href = requestMailto("info@tsugiraku.jp", { title: "児童手当の認定請求書を出す", regionName: "東京都世田谷区" });
    expect(href.startsWith("mailto:info@tsugiraku.jp?subject=")).toBe(true);
    const q = new URLSearchParams(href.split("?")[1]);
    expect(q.get("subject")).toBe("【依頼】児童手当の認定請求書を出す（世田谷区）");
    const body = q.get("body") ?? "";
    expect(body).toContain("■ 依頼したい手続き: 児童手当の認定請求書を出す");
    expect(body).toContain("■ お住まいの区: 世田谷区");
    for (const banned of ["■ 氏名", "■ お名前", "■ 住所", "■ 電話", "■ マイナンバー"]) expect(body).not.toContain(banned);
    expect(body).toContain("氏名・住所・マイナンバーは、まだ書かないでください");
  });
  it("手続きが分からないときも、送れる形になる", () => {
    const q = new URLSearchParams(requestMailto("info@tsugiraku.jp", {}).split("?")[1]);
    expect(q.get("subject")).toBe("【依頼】手続きの書類づくり");
  });
});
