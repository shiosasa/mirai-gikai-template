import type {
  ElectionCandidateRecord,
  ElectionSettingRecord,
} from "@mirai-gikai/shared/elections/election-utils";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ElectionSpecialView } from "./election-special-view";

const baseSetting: ElectionSettingRecord = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "city-council-2026",
  title: "2026年 市議会議員選挙",
  is_published: true,
  show_on_top: true,
  notice_date: "2099-04-05",
  early_voting_start: "2099-04-06",
  early_voting_end: "2099-04-11",
  voting_date: "2099-04-12",
  policy_note: "中立的に掲載します。",
  issue_fields: [{ key: "welfare", label: "暮らし・福祉" }],
  created_at: "2026-04-01T00:00:00Z",
  updated_at: "2026-04-01T00:00:00Z",
};

const baseCandidate: ElectionCandidateRecord = {
  id: "22222222-2222-4222-8222-222222222222",
  election_id: baseSetting.id,
  election_slug: baseSetting.slug,
  district: null,
  name: "候補 花子",
  kana: "こうほ はなこ",
  age: 42,
  status: "現職",
  party_support: "無所属",
  profile_summary: "経歴サマリー",
  policy_tags: ["子育て支援"],
  avatar_url: null,
  social_links: [],
  source_category: "gazette",
  gazette_url: "https://example.com/gazette.pdf",
  gazette_published_at: "2026-04-05",
  press_summary: "要旨",
  press_sources: [],
  is_ai_summarized: true,
  issue_answers: { welfare: "福祉を充実します。" },
  contact_status: "回答済",
  direct_headline: "住み続けられるまちへ",
  direct_answers: {},
  answered_at: "2026-04-06",
  official_url: null,
  sns_url: null,
  source_note: null,
  election_result: "elected",
  vote_count: 12345,
  is_published: true,
  created_at: "2026-04-01T00:00:00Z",
  updated_at: "2026-04-01T00:00:00Z",
};

describe("ElectionSpecialView", () => {
  it("renders preparing view when is_published is false", () => {
    const html = renderToStaticMarkup(
      <ElectionSpecialView
        setting={{ ...baseSetting, is_published: false }}
        candidates={[]}
      />
    );
    expect(html).toContain("準備中");
    expect(html).not.toContain("候補 花子");
  });

  it("renders result badge, formatted vote count, and gazette link without losing labels", () => {
    const html = renderToStaticMarkup(
      <ElectionSpecialView setting={baseSetting} candidates={[baseCandidate]} />
    );
    expect(html).toContain("開票結果・当選情報掲載中");
    expect(html).toContain("当選");
    expect(html).toContain("得票数：12,345票");
    expect(html).toContain("似顔絵作成中");
    expect(html).toContain('href="https://example.com/gazette.pdf"');
    expect(html).toContain("立候補予定者一覧");
    expect(html).not.toContain("落選");
  });

  it("renders integrated AI interview banner and up to 3 voices initially with expand button", () => {
    const voices = [1, 2, 3, 4].map((idx) => ({
      reportId: `voice-${idx}`,
      municipalityConnectionLabel: "市内在住",
      stance: "neutral" as const,
      roleLabel: `市民${idx}`,
      summary: `市民の声テキスト${idx}`,
    }));

    const html = renderToStaticMarkup(
      <ElectionSpecialView
        setting={baseSetting}
        candidates={[baseCandidate]}
        hasPublicInterview
        voices={voices}
      />
    );

    expect(html).toContain("匿名AIインタビュー");
    expect(html).toContain('href="/elections/city-council-2026/interview"');
    expect(html).toContain("みんなの生の声（4件）");
    expect(html).toContain("市民の声テキスト1");
    expect(html).toContain("市民の声テキスト3");
    expect(html).not.toContain("市民の声テキスト4");
    expect(html).toContain("続きを見る（残り1件）");
  });
});
