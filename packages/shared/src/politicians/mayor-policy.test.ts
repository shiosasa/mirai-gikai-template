import { describe, expect, it } from "vitest";
import { extractMayorPolicy, formatMayorPolicyHeading } from "./mayor-policy";

describe("shared mayor policy preview", () => {
  it("uses the same five-pillar and motto recognition for admin and public views", () => {
    expect(
      extractMayorPolicy(
        "「確認用方針」を基本方針とし、「A」、「B」、「C」、「D」と「E」の５つの柱。"
      )
    ).toEqual({ motto: "確認用方針", pillars: ["A", "B", "C", "D", "E"] });
  });

  it("supports three, four, six or more pillars and omits count words when absent", () => {
    expect(
      extractMayorPolicy(
        "「未来へ」を基本方針とし、「教育」「福祉」「防災」の3つの柱を掲げています。"
      )
    ).toEqual({ motto: "未来へ", pillars: ["教育", "福祉", "防災"] });
    expect(
      extractMayorPolicy("「A」「B」「C」「D」の4つを柱としています。")
    ).toEqual({ motto: null, pillars: ["A", "B", "C", "D"] });
    expect(
      extractMayorPolicy(
        "「A」「B」「C」「D」「E」「F」をまちづくりの柱としています。"
      )
    ).toEqual({ motto: null, pillars: ["A", "B", "C", "D", "E", "F"] });
  });

  it("formats heading according to the extracted pillar count", () => {
    expect(formatMayorPolicyHeading(0)).toBe("まちづくりの柱");
    expect(formatMayorPolicyHeading(3)).toBe("まちづくりの3つの柱");
    expect(formatMayorPolicyHeading(6)).toBe("まちづくりの6つの柱");
  });

  it("never invents pillars for unrelated or cleared biography text", () => {
    expect(extractMayorPolicy(null)).toEqual({ motto: null, pillars: [] });
    expect(extractMayorPolicy("経歴のみです。")).toEqual({
      motto: null,
      pillars: [],
    });
  });
});
