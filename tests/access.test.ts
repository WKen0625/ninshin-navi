// 招待制（lib/access.ts）。始める日が決まるまでは何も変わらないこと・流産や死産の手続きに鍵をかけないこと。
import { describe, expect, it } from "vitest";
import { ACCESS_GATE, accessValid, gateStatus, isCodeShape, isLocked, needsRecheck, normalizeCode, parseAccess, splitLocked } from "../lib/access";

describe("招待制", () => {
  it("始める日が無ければ何も変わらない。先の日付なら予告だけ、その日から鍵", () => {
    expect(gateStatus("2026-12-16", { startsOn: null })).toBe("off");
    expect(gateStatus("2027-01-14", { startsOn: "2027-01-15" })).toBe("announced");
    expect(gateStatus("2027-01-15", { startsOn: "2027-01-15" })).toBe("on");
    expect(ACCESS_GATE.freeItems).toBe(2);
    // 始める日を入れるときは、日付の形で（2027-01-15）
    if (ACCESS_GATE.startsOn != null) expect(ACCESS_GATE.startsOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("鍵がかかるのは、始まっていて・コードが無く・流産や死産の手続きでないときだけ", () => {
    expect(isLocked({ status: "on", unlocked: false, loss: false })).toBe(true);
    expect(isLocked({ status: "on", unlocked: true, loss: false })).toBe(false);
    expect(isLocked({ status: "on", unlocked: false, loss: true })).toBe(false);
    expect(isLocked({ status: "announced", unlocked: false, loss: false })).toBe(false);
    expect(isLocked({ status: "off", unlocked: false, loss: false })).toBe(false);
  });

  it("鍵がかかっているときは先頭の件数だけ出す。かかっていなければ全部", () => {
    expect(splitLocked([1, 2, 3, 4], 1, true)).toEqual({ open: [1], hidden: [2, 3, 4] });
    expect(splitLocked([1, 2, 3, 4], 0, true)).toEqual({ open: [], hidden: [1, 2, 3, 4] });
    expect(splitLocked([1, 2, 3, 4], 1, false)).toEqual({ open: [1, 2, 3, 4], hidden: [] });
  });

  it("コードは、小文字・空白・ハイフンをそろえてから確かめる", () => {
    expect(normalizeCode(" tsg-ab12 cd34 ")).toBe("TSGAB12CD34");
    expect(isCodeShape("TSGAB12CD34")).toBe(true);
    expect(isCodeShape("ABC")).toBe(false);
    expect(isCodeShape("TSG-AB12-CD34")).toBe(false);
  });

  it("端末に残した印: 壊れていれば無いものとして扱う。期限の日までは使える。30日ごとに確かめ直す", () => {
    const a = parseAccess(JSON.stringify({ code: "TSGAB12CD34", kind: "company", until: "2027-03-31", checked: "2027-01-01" }))!;
    expect(a.kind).toBe("company");
    expect(accessValid(a, "2027-03-31")).toBe(true);
    expect(accessValid(a, "2027-04-01")).toBe(false);
    expect(accessValid(null, "2027-01-01")).toBe(false);
    expect(needsRecheck(a, "2027-01-30")).toBe(false);
    expect(needsRecheck(a, "2027-01-31")).toBe(true);
    // 期限を過ぎたら、30日を待たずに確かめ直す（契約が続いて期限が延びていれば、入れ直さずに使える）。同じ日に2回は確かめない
    const b = { ...a, checked: "2027-03-20" };
    expect(needsRecheck(b, "2027-03-31")).toBe(false);
    expect(needsRecheck(b, "2027-04-01")).toBe(true);
    expect(needsRecheck({ ...b, checked: "2027-04-01" }, "2027-04-01")).toBe(false);
    expect(needsRecheck({ ...b, until: null }, "2027-04-01")).toBe(false);
    for (const bad of ["", "{", JSON.stringify({ code: "x", kind: "company", checked: "2027-01-01" }), JSON.stringify({ code: "TSGAB12CD34", kind: "vip", checked: "2027-01-01" }), JSON.stringify({ code: "TSGAB12CD34", kind: "invite" })]) expect(parseAccess(bad), bad).toBeNull();
    expect(parseAccess(JSON.stringify({ code: "TSGAB12CD34", kind: "invite", checked: "2027-01-01" }))?.until).toBeNull();
  });
});
