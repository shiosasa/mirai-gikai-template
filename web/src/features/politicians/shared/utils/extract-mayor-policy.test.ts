import { describe, expect, it } from "vitest";
import {
  extractMayorPolicy,
  formatMayorPolicyHeading,
} from "./extract-mayor-policy";

describe("extractMayorPolicy", () => {
  it("extracts the motto and five pillars from the stored biography", () => {
    const bio =
      "足立市長は「ひとが真ん中。」を基本方針とし、「ひとを守る」「ひとを育む」「ひとを支える」「ひとを豊かに」「ひとを元気に」の5つをまちづくりの柱として掲げています。";

    expect(extractMayorPolicy(bio)).toEqual({
      motto: "ひとが真ん中。",
      pillars: [
        "ひとを守る",
        "ひとを育む",
        "ひとを支える",
        "ひとを豊かに",
        "ひとを元気に",
      ],
    });
  });

  it("extracts flexible pillar counts such as 3, 4, or 6+ pillars", () => {
    expect(
      extractMayorPolicy("「A」「B」「C」の3つを柱としています。")
    ).toEqual({ motto: null, pillars: ["A", "B", "C"] });
    expect(
      extractMayorPolicy("「A」「B」「C」「D」の4つを柱としています。")
    ).toEqual({ motto: null, pillars: ["A", "B", "C", "D"] });
    expect(
      extractMayorPolicy(
        "「理念」を基本方針とし、「A」「B」「C」「D」「E」「F」の6つの柱を掲げています。"
      )
    ).toEqual({ motto: "理念", pillars: ["A", "B", "C", "D", "E", "F"] });
  });

  it("does not label unrelated quotes or null as pillars", () => {
    expect(extractMayorPolicy("「受賞歴」があります。")).toEqual({
      motto: null,
      pillars: [],
    });
    expect(extractMayorPolicy(null)).toEqual({ motto: null, pillars: [] });
  });

  it("handles Japanese separators and a full-width number", () => {
    expect(
      extractMayorPolicy("「A」、「B」、「C」、「D」と「E」の５つの柱。")
        .pillars
    ).toEqual(["A", "B", "C", "D", "E"]);
  });

  it("formats heading dynamically based on pillar count", () => {
    expect(formatMayorPolicyHeading(4)).toBe("まちづくりの4つの柱");
    expect(formatMayorPolicyHeading(0)).toBe("まちづくりの柱");
  });
});
