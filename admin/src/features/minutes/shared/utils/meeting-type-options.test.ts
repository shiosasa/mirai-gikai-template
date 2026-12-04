import { describe, expect, it } from "vitest";
import {
  buildMeetingTypeFilterOptions,
  buildMeetingTypeFormOptions,
  getDefaultMeetingType,
} from "./meeting-type-options";

describe("meeting-type-options", () => {
  it("returns default meeting type based on plenaryOnly and currentType", () => {
    expect(getDefaultMeetingType(false)).toBe("本会議");
    expect(getDefaultMeetingType(true)).toBe("定例会");
    expect(getDefaultMeetingType(true, "本会議")).toBe("本会議");
    expect(getDefaultMeetingType(false, "臨時会")).toBe("臨時会");
  });

  it("builds form options and preserves existing out-of-mode meeting types", () => {
    expect(buildMeetingTypeFormOptions(false)).toEqual([
      { value: "本会議", label: "本会議" },
      { value: "委員会", label: "委員会" },
    ]);
    expect(buildMeetingTypeFormOptions(true)).toEqual([
      { value: "定例会", label: "定例会" },
      { value: "臨時会", label: "臨時会" },
    ]);
    expect(buildMeetingTypeFormOptions(true, "本会議")).toEqual([
      { value: "定例会", label: "定例会" },
      { value: "臨時会", label: "臨時会" },
      { value: "本会議", label: "本会議" },
    ]);
    expect(buildMeetingTypeFormOptions(false, "臨時会")).toEqual([
      { value: "本会議", label: "本会議" },
      { value: "委員会", label: "委員会" },
      { value: "臨時会", label: "臨時会" },
    ]);
  });

  it("builds filter options for plenary-only and standard modes", () => {
    expect(buildMeetingTypeFilterOptions(false).map((o) => o.value)).toEqual([
      "",
      "本会議",
      "委員会",
    ]);
    expect(buildMeetingTypeFilterOptions(true).map((o) => o.value)).toEqual([
      "",
      "定例会",
      "臨時会",
      "本会議",
    ]);
    expect(
      buildMeetingTypeFilterOptions(true, "委員会").map((o) => o.value)
    ).toEqual(["", "定例会", "臨時会", "本会議", "委員会"]);
  });
});
