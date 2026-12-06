// 「Tsugirakuチームに相談する」（lib/request-service.ts・lib/request-i18n.ts）。
// 役所や健康保険に出す書類を、報酬を得て代わりに作れるのは有資格者だけ（行政書士法19条・社会保険労務士法27条・税理士法52条）。
// 設定をまちがえて、資格のある人の記載が無いまま「書類を作ります」と公開しないための検査と、5言語の文言の検査。

import { describe, expect, it } from "vitest";
import { LANGS } from "../lib/i18n";
import { REQUEST_TEXT } from "../lib/request-i18n";
import { REQUEST_SERVICE, requestable, requestButtonLabel, requestHref, requestLangOf, requestMailto, requestServiceProblem, requestShown } from "../lib/request-service";

describe("相談の受付の設定", () => {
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
  it("ボタンの名前: 案内だけのときは「相談する」。書類を作る形の日本語は「依頼する」", () => {
    expect(requestButtonLabel("ja", "support_only")).toBe("Tsugirakuチームに相談する");
    expect(requestButtonLabel("en", "support_only")).toBe("Ask the Tsugiraku team");
    expect(requestButtonLabel("ja", "partner")).toBe("Tsugirakuチームに依頼する");
  });
});

describe("ボタンを出す手続き", () => {
  it("案内だけ（support_only）のときは、手続きのあるところすべてに出す（運営者の指示。日本語が難しい人は、受診や面接でも手が止まる）", () => {
    for (const title of ["産前産後期間の国民年金保険料の免除を届け出る", "児童手当を申請する", "妊婦健診を受ける（受診票を毎回提出）", "みなとプレママ応援事業（妊婦全員面接）を受ける"]) {
      expect(requestable({ title }, ["ward"], "support_only"), title).toBe(true);
    }
    expect(requestable({ title: "分娩施設を選び、電話で分娩予約する", deadline_base: "facility" }, ["facility"], "support_only")).toBe(true);
  });
  it("書類を作る形（partner・licensed）のときは、書類を出す手続きだけ。医療機関が相手の手続きには出さない", () => {
    expect(requestable({ title: "産前産後期間の国民年金保険料の免除を届け出る" }, ["ward"], "partner")).toBe(true);
    expect(requestable({ title: "（会社員など）出産手当金を請求する" }, ["employer"], "licensed")).toBe(true);
    expect(requestable({ title: "分娩施設を選び、電話で分娩予約する", deadline_base: "facility" }, ["facility"], "partner")).toBe(false);
    expect(requestable({ title: "出産育児一時金の「直接支払制度」の書類を分娩施設で書く" }, ["facility"], "partner")).toBe(false);
    expect(requestable({ title: "みなとプレママ応援事業（妊婦全員面接）を受ける" }, ["ward"], "partner")).toBe(false);
  });
});

describe("病院と締切の画面・流産や死産のときの画面", () => {
  // 2026-12-07 運営者の指示「病院と締切のボタンの間にも相談ボタンを置いて。すべて反映して」。
  // 相談は運営自身の無料の案内。有料の形に変えたら、この2か所からは自動で消える（病院の画面に製品を置かない＝設計原則8）
  it("案内だけ（無料）のあいだは出る。有料の形（partner・licensed）では出ない。公開の設定が切なら、どこにも出ない", () => {
    expect(requestShown({ freeOnly: true }, { enabled: true, mode: "support_only" })).toBe(true);
    expect(requestShown({ freeOnly: true }, { enabled: true, mode: "partner" })).toBe(false);
    expect(requestShown({ freeOnly: true }, { enabled: true, mode: "licensed" })).toBe(false);
    expect(requestShown({ freeOnly: false }, { enabled: true, mode: "partner" })).toBe(true);
    expect(requestShown({ freeOnly: false }, { enabled: false, mode: "support_only" })).toBe(false);
    expect(requestShown({ freeOnly: true }, { enabled: false, mode: "support_only" })).toBe(false);
  });
  it("病院と締切の画面からは、分娩予約の相談として開く（手続きの id があるときは、そちらを使う）", () => {
    expect(requestHref(null, "13103", "ja", "booking")).toBe("/request?about=booking&region=13103");
    expect(requestHref(null, "13103", "en", "booking")).toBe("/en/request?about=booking&region=13103");
    expect(requestHref("jp.s02", "13103", "ja", "booking")).toBe("/request?step=jp.s02&region=13103");
  });
  it("流産・死産のあとの相談では、どの言語のひな形でも「出産予定日」をたずねない", () => {
    for (const lang of LANGS) {
      const normal = new URLSearchParams(requestMailto("info@tsugiraku.jp", { title: "死産届を出す", regionName: "東京都港区", lang }).split("?")[1]).get("body") ?? "";
      const loss = new URLSearchParams(requestMailto("info@tsugiraku.jp", { title: "死産届を出す", regionName: "東京都港区", lang, loss: true }).split("?")[1]).get("body") ?? "";
      const due = REQUEST_TEXT[lang].mail.due.trim();
      expect(normal, lang).toContain(due);
      expect(loss, lang).not.toContain(due);
      expect(loss.split("\n").filter((l) => /^(■|- )/.test(l)).length, lang).toBe(3);
    }
  });
});

describe("言語", () => {
  it("ブラウザの言語に日本語が入っていれば日本語。無ければ、対応している最初の言語（無ければ英語）", () => {
    expect(requestLangOf(["ja-JP", "en-US"])).toBe("ja");
    expect(requestLangOf(["en-US", "ja"])).toBe("ja");
    expect(requestLangOf(["en-US"])).toBe("en");
    expect(requestLangOf(["zh-CN", "en"])).toBe("zh");
    expect(requestLangOf(["ko-KR"])).toBe("ko");
    expect(requestLangOf(["ru-RU"])).toBe("ru");
    expect(requestLangOf(["fr-FR"])).toBe("en");
    expect(requestLangOf(["vi", "ko"])).toBe("ko");
    expect(requestLangOf([])).toBe("en");
  });
  it("受付の画面の場所: 日本語は /request、ほかは /<lang>/request。手続きの id と区のコードだけを付ける（題名の文字は付けない）", () => {
    expect(requestHref("jp.s12", "13112")).toBe("/request?step=jp.s12&region=13112");
    expect(requestHref()).toBe("/request");
    expect(requestHref("jp.s12", "13112", "en")).toBe("/en/request?step=jp.s12&region=13112");
    expect(requestHref(null, null, "zh")).toBe("/zh/request");
  });
  it("5言語の文言がそろっている（項目の数が同じで、空の文字が無い）", () => {
    const ja = REQUEST_TEXT.ja;
    for (const lang of LANGS) {
      const t = REQUEST_TEXT[lang];
      expect(Object.keys(t).sort(), lang).toEqual(Object.keys(ja).sort());
      expect(t.can.length, lang).toBe(ja.can.length);
      expect(t.cannot.length, lang).toBe(ja.cannot.length);
      expect(t.flow.length, lang).toBe(ja.flow.length);
      for (const s of [t.button, t.title, t.lead, t.langNote, t.procedure, t.mailButton, t.mailHint, t.canTitle, t.cannotTitle, t.flowTitle, t.feeTitle, t.fee, t.privacyTitle, t.privacy, t.noHealth, t.policy, t.disclaimer, ...t.can, ...t.cannot, ...t.flow.flatMap((f) => [f.title, f.body])]) expect(s.trim().length, lang).toBeGreaterThan(0);
      expect(t.mailFallback, lang).toContain("{contact}");
    }
  });
});

describe("相談のメール", () => {
  it("日本語: 件名に手続きと区。本文のひな形に、氏名・住所・マイナンバーを書く欄を作らない（設計原則5）", () => {
    const href = requestMailto("info@tsugiraku.jp", { title: "児童手当を申請する", regionName: "東京都世田谷区" });
    expect(href.startsWith("mailto:info@tsugiraku.jp?subject=")).toBe(true);
    const q = new URLSearchParams(href.split("?")[1]);
    expect(q.get("subject")).toBe("【相談】児童手当を申請する（世田谷区）");
    const body = q.get("body") ?? "";
    expect(body).toContain("■ 相談したい手続き: 児童手当を申請する");
    expect(body).toContain("■ お住まいの区: 世田谷区");
    for (const banned of ["■ 氏名", "■ お名前", "■ 住所", "■ 電話", "■ マイナンバー"]) expect(body).not.toContain(banned);
    expect(body).toContain("氏名・住所・マイナンバーは、まだ書かないでください");
    expect(body).toContain("体調や健診の結果は、書かないでください");
  });
  it("どの言語でも、ひな形の欄は4つ（手続き・区・予定日・困っていること）だけで、名前や住所の欄は無い", () => {
    for (const lang of LANGS) {
      const q = new URLSearchParams(requestMailto("info@tsugiraku.jp", { title: "児童手当を申請する", regionName: "東京都港区", lang }).split("?")[1]);
      const lines = (q.get("body") ?? "").split("\n");
      // 欄（■ か - で始まる行）は4つ
      expect(lines.filter((l) => /^(■|- )/.test(l)).length, lang).toBe(4);
      // 手続きの名前（日本語のまま）と区が入る
      expect(lines.some((l) => l.endsWith("児童手当を申請する")), lang).toBe(true);
      expect(lines.some((l) => l.endsWith("港区")), lang).toBe(true);
      // 最後の注記に My Number（マイナンバー）と健康のことが入っている
      const note = lines[lines.length - 1];
      expect(/マイナンバー|My Number|마이넘버/.test(note), lang).toBe(true);
      expect((q.get("subject") ?? "").includes("児童手当を申請する"), lang).toBe(true);
    }
  });
  it("手続きが分からないときも、送れる形になる", () => {
    expect(new URLSearchParams(requestMailto("info@tsugiraku.jp", {}).split("?")[1]).get("subject")).toBe("【相談】妊娠・出産の手続き");
    expect(new URLSearchParams(requestMailto("info@tsugiraku.jp", { lang: "en" }).split("?")[1]).get("subject")).toBe("[Question] Pregnancy and childbirth paperwork");
  });
});
