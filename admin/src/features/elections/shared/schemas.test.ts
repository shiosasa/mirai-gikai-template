import { describe, expect, it } from "vitest";
import {
  electionCandidateInputSchema,
  electionSettingInputSchema,
} from "./schemas";

describe("election schemas", () => {
  it("validates election setting input and issue_fields", () => {
    const valid = electionSettingInputSchema.safeParse({
      slug: "city-council-2026",
      title: "2026年 市議会議員選挙",
      is_published: true,
      show_on_top: true,
      notice_date: "2026-04-05",
      voting_date: "2026-04-12",
      issue_fields: [{ key: "welfare", label: "暮らし・福祉" }],
    });
    expect(valid.success).toBe(true);

    const badSlug = electionSettingInputSchema.safeParse({
      slug: "Invalid Slug!",
      title: "選挙",
    });
    expect(badSlug.success).toBe(false);
  });

  it("validates candidate result, vote_count, and rejects losing result", () => {
    const base = {
      election_id: "11111111-1111-4111-8111-111111111111",
      election_slug: "city-council-2026",
      name: "候補 太郎",
      kana: "こうほ たろう",
      election_result: "elected",
      vote_count: 12345,
    };
    expect(electionCandidateInputSchema.safeParse(base).success).toBe(true);
    expect(
      electionCandidateInputSchema.safeParse({
        ...base,
        election_result: "lost",
      }).success
    ).toBe(false);
    expect(
      electionCandidateInputSchema.safeParse({ ...base, vote_count: -5 })
        .success
    ).toBe(false);
  });
});
