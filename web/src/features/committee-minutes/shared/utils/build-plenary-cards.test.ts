import { describe, expect, it } from "vitest";
import { buildPlenaryCards } from "./build-plenary-cards";

describe("buildPlenaryCards", () => {
  it("builds individual cards per meeting with meetingId links and badges", () => {
    const cards = buildPlenaryCards([
      {
        id: 10,
        title: "令和8年 第1回定例会",
        meetingType: "定例会",
        sessionCount: 3,
        sessions: [{ id: 101 }, { id: 102 }, { id: 103 }],
      },
      {
        id: 11,
        title: "令和8年 第1回臨時会",
        meetingType: "臨時会",
        sessionCount: 1,
        sessions: [{ id: 104 }],
      },
      {
        id: 12,
        title: "令和7年 第4回定例会",
        meetingType: "本会議",
        sessionCount: 2,
        sessions: [{ id: 105 }, { id: 106 }],
      },
      {
        id: 13,
        title: "令和7年 第2回臨時会",
        meetingType: "本会議",
        sessionCount: 1,
        sessions: [{ id: 107 }],
      },
    ]);

    expect(cards).toEqual([
      {
        id: 10,
        title: "令和8年 第1回定例会",
        href: "/committees/plenary?meetingId=10",
        badgeLabel: "定例会",
        isExtraordinary: false,
        sessionCount: 3,
        sessionIds: [101, 102, 103],
      },
      {
        id: 11,
        title: "令和8年 第1回臨時会",
        href: "/committees/plenary?meetingId=11",
        badgeLabel: "臨時会",
        isExtraordinary: true,
        sessionCount: 1,
        sessionIds: [104],
      },
      {
        id: 12,
        title: "令和7年 第4回定例会",
        href: "/committees/plenary?meetingId=12",
        badgeLabel: "定例会",
        isExtraordinary: false,
        sessionCount: 2,
        sessionIds: [105, 106],
      },
      {
        id: 13,
        title: "令和7年 第2回臨時会",
        href: "/committees/plenary?meetingId=13",
        badgeLabel: "臨時会",
        isExtraordinary: true,
        sessionCount: 1,
        sessionIds: [107],
      },
    ]);
  });
});
