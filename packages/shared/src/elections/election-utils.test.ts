import { describe, expect, it } from "vitest";
import {
  buildElectionInterviewDefaultQuestions,
  DEFAULT_ELECTION_ISSUE_FIELDS,
  ELECTION_INTERVIEW_DEFAULT_KNOWLEDGE,
} from "./election-constants";
import {
  extractDistinctDistricts,
  filterCandidatesByDistrict,
  formatDateWithWeekdayJa,
  formatVoteCountJa,
  getCandidateTermByNoticeDate,
  getElectionResultBadgeLabel,
  getPressSourceDisplayLabel,
  getTodayJstDateString,
  hasAnyElectionResult,
  normalizeElectionResult,
  normalizeOptionalUrl,
  normalizePressSources,
  normalizeSocialLinks,
  normalizeStringRecord,
  normalizeVoteCount,
  resolveEffectiveIssueFields,
  shouldShowElectionOnTop,
  sortCandidatesByKana,
} from "./election-utils";

describe("election-utils", () => {
  it("computes JST date and candidate term based on notice date", () => {
    const today = getTodayJstDateString(new Date("2026-04-04T15:30:00Z"));
    expect(today).toBe("2026-04-05");
    expect(getCandidateTermByNoticeDate("2026-04-05", "2026-04-04")).toBe(
      "立候補予定者"
    );
    expect(getCandidateTermByNoticeDate("2026-04-05", "2026-04-05")).toBe(
      "立候補者"
    );
    expect(getCandidateTermByNoticeDate("2026-04-05", "2026-04-12")).toBe(
      "立候補者"
    );
    expect(getCandidateTermByNoticeDate(null, "2026-04-12")).toBe(
      "立候補予定者"
    );
  });

  it("normalizes election results without any losing label", () => {
    expect(normalizeElectionResult("elected")).toBe("elected");
    expect(normalizeElectionResult("projected")).toBe("projected");
    expect(normalizeElectionResult("uncontested")).toBe("uncontested");
    expect(normalizeElectionResult("lost")).toBe("none");
    expect(getElectionResultBadgeLabel("none")).toBeNull();
    expect(getElectionResultBadgeLabel("projected")).toBe("当確");
    expect(getElectionResultBadgeLabel("elected")).toBe("当選");
    expect(getElectionResultBadgeLabel("uncontested")).toBe("無投票当選");
  });

  it("normalizes and formats vote counts", () => {
    expect(normalizeVoteCount(123456)).toBe(123456);
    expect(normalizeVoteCount("4500")).toBe(4500);
    expect(normalizeVoteCount(0)).toBe(0);
    expect(normalizeVoteCount(-1)).toBeNull();
    expect(normalizeVoteCount("")).toBeNull();
    expect(formatVoteCountJa(123456)).toBe("123,456票");
    expect(formatVoteCountJa(null)).toBeNull();
  });

  it("sorts candidates by kana and filters by district", () => {
    const list = [
      { name: "佐藤", kana: "さとう", district: "A区" },
      { name: "青木", kana: "あおき", district: "B区" },
      { name: "伊藤", kana: "いとう", district: "A区" },
    ];
    expect(sortCandidatesByKana(list).map((c) => c.name)).toEqual([
      "青木",
      "伊藤",
      "佐藤",
    ]);
    expect(extractDistinctDistricts(list)).toEqual(["A区", "B区"]);
    expect(filterCandidatesByDistrict(list, "A区")).toHaveLength(2);
    expect(filterCandidatesByDistrict(list, "all")).toHaveLength(3);
  });

  it("validates URLs, issue fields, social links, press sources, and string records", () => {
    expect(normalizeOptionalUrl("https://example.com/a.pdf")).toBe(
      "https://example.com/a.pdf"
    );
    expect(normalizeOptionalUrl("javascript:alert(1)")).toBeNull();
    expect(resolveEffectiveIssueFields([])).toEqual(
      DEFAULT_ELECTION_ISSUE_FIELDS
    );
    expect(
      resolveEffectiveIssueFields([{ key: "k1", label: "争点1" }])
    ).toEqual([{ key: "k1", label: "争点1" }]);

    expect(
      normalizeSocialLinks([
        { type: "x", url: "https://x.com/example" },
        { type: "invalid", url: "https://x.com/bad" },
        { type: "official", url: "javascript:alert(1)" },
      ])
    ).toEqual([{ type: "x", url: "https://x.com/example" }]);

    expect(
      normalizePressSources([
        { title: "新聞記事", url: "https://example.com/news", date: "2026-04-01" },
        { title: "", url: "https://example.com/empty" },
      ])
    ).toEqual([
      { title: "新聞記事", url: "https://example.com/news", date: "2026-04-01" },
    ]);

    expect(
      normalizeStringRecord({ a: "  回答  ", b: "   ", c: 123 })
    ).toEqual({ a: "回答" });
  });

  it("formats dates with weekday and checks top/result helpers", () => {
    expect(formatDateWithWeekdayJa("2026-04-12")).toBe("2026年4月12日（日）");
    expect(getPressSourceDisplayLabel("gazette")).toBe("選挙公報ベース");
    expect(shouldShowElectionOnTop({ is_published: true, show_on_top: true })).toBe(
      true
    );
    expect(
      shouldShowElectionOnTop({ is_published: false, show_on_top: true })
    ).toBe(false);
    expect(hasAnyElectionResult([{ election_result: "none" }])).toBe(false);
    expect(
      hasAnyElectionResult([
        { election_result: "none" },
        { election_result: "elected" },
      ])
    ).toBe(true);
  });

  it("builds 4 default election interview questions using the given municipality name", () => {
    const questions = buildElectionInterviewDefaultQuestions("テスト市");
    expect(questions).toHaveLength(4);
    expect(questions[0].question).toContain("テスト市");
    expect(questions[2].question).toContain("テスト市");
    expect(ELECTION_INTERVIEW_DEFAULT_KNOWLEDGE).toContain("中立性");
  });
});
