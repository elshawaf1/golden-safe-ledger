import { describe, expect, it } from "vitest";
import { cairoToday, egp, isOutflow, MOVEMENT_LABELS } from "@/lib/shop";

describe("shop helpers", () => {
  it("uses comma thousands separators and drops trailing zeros", () => {
    expect(egp(100)).toBe("100 ج.م");
    expect(egp(1234.5)).toBe("1,234.5 ج.م");
    expect(egp(12.25)).toBe("12.25 ج.م");
  });

  it("treats purchases and manual deductions as outflows", () => {
    expect(isOutflow("purchase")).toBe(true);
    expect(isOutflow("manual_deduction")).toBe(true);
    expect(isOutflow("sale")).toBe(false);
    expect(isOutflow("manual_addition")).toBe(false);
    expect(isOutflow("opening")).toBe(false);
  });

  it("labels every movement type in Arabic", () => {
    for (const type of ["opening", "sale", "purchase", "manual_addition", "manual_deduction"]) {
      expect(MOVEMENT_LABELS[type]).toBeTruthy();
    }
  });

  it("returns today's date in Cairo as YYYY-MM-DD", () => {
    expect(cairoToday()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
