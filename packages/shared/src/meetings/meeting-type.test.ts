import { describe, expect, it } from "vitest";
import {
  ALL_MEETING_TYPES,
  PLENARY_ONLY_MEETING_TYPES,
  STANDARD_MEETING_TYPES,
  isCommitteeMeetingType,
  isPlenaryMeetingType,
} from "./meeting-type";

describe("meeting-type helpers", () => {
  it("treats 本会議, 定例会, and 臨時会 as plenary meeting types", () => {
    expect(STANDARD_MEETING_TYPES).toEqual(["本会議", "委員会"]);
    expect(PLENARY_ONLY_MEETING_TYPES).toEqual(["定例会", "臨時会"]);
    expect(ALL_MEETING_TYPES).toEqual(["本会議", "委員会", "定例会", "臨時会"]);

    for (const type of ["本会議", "定例会", "臨時会"]) {
      expect(isPlenaryMeetingType(type)).toBe(true);
      expect(isCommitteeMeetingType(type)).toBe(false);
    }
    expect(isPlenaryMeetingType("委員会")).toBe(false);
    expect(isCommitteeMeetingType("委員会")).toBe(true);
    expect(isPlenaryMeetingType("その他")).toBe(false);
    expect(isCommitteeMeetingType("その他")).toBe(false);
  });
});
