import { describe, expect, it } from "vitest";
import { extractMayorPolicy, resolveMayorPolicy } from "./mayor-policy";

describe("shared mayor policy preview", () => {
  it("uses the same five-pillar and motto recognition for admin and public views", () => {
    expect(
      extractMayorPolicy(
        "「確認用方針」を基本方針とし、「A」、「B」、「C」、「D」と「E」の５つの柱。"
      )
    ).toEqual({ motto: "確認用方針", pillars: ["A", "B", "C", "D", "E"] });
  });

  it("never invents pillars for unrelated or cleared biography text", () => {
    expect(extractMayorPolicy(null)).toEqual({ motto: null, pillars: [] });
    expect(extractMayorPolicy("経歴のみです。")).toEqual({ motto: null, pillars: [] });
  });

  it("prioritizes dedicated policy fields over bio and defaults heading from pillar count", () => {
    expect(
      resolveMayorPolicy({
        bio: "「旧方針」を基本方針とし、「A」、「B」、「C」、「D」と「E」の5つの柱。",
        policy_motto: "新しい基本方針",
        policy_heading: null,
        policy_pillars: ["子育て支援", "防災強化", "地域経済"],
      })
    ).toEqual({
      motto: "新しい基本方針",
      heading: "まちづくりの3つの柱",
      pillars: ["子育て支援", "防災強化", "地域経済"],
    });
  });

  it("supports custom heading and motto-only input, and falls back to bio when empty", () => {
    expect(
      resolveMayorPolicy({
        bio: "「旧方針」を基本方針とし、「A」、「B」、「C」、「D」と「E」の5つの柱。",
        policy_motto: "基本方針のみ",
        policy_heading: "  ",
        policy_pillars: [],
      })
    ).toEqual({
      motto: "基本方針のみ",
      heading: null,
      pillars: [],
    });

    expect(
      resolveMayorPolicy({
        bio: "「確認用方針」を基本方針とし、「A」、「B」、「C」、「D」と「E」の5つの柱。",
        policy_motto: null,
        policy_heading: null,
        policy_pillars: null,
      })
    ).toEqual({
      motto: "確認用方針",
      heading: "まちづくりの5つの柱",
      pillars: ["A", "B", "C", "D", "E"],
    });
  });
});
