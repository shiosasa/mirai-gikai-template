import { describe, expect, it } from "vitest";
import { siteConfig } from "../config/site-config";
import { resolveCouncilActivityStatus } from "./session-status";
import {
  createHomepageFields,
  homepageDefaults,
  homepageGuide,
  homepageKeys,
  homepageFields,
  isCitySectionVisible,
  isFlowerVisible,
  isPlenaryOnlyMinutes,
  isPoliticiansVisible,
  isTreeVisible,
  isHomepageUrl,
  parseHomepageContent,
  parseHomepageRevision,
} from "./content";

describe("homepage content", () => {
  it("accepts every existing field and preserves the initial content", () => {
    expect(parseHomepageContent(homepageDefaults)).toEqual(homepageDefaults);
    expect(homepageKeys).toHaveLength(70);
  });
  it("derives default texts from siteConfig without municipality literals", () => {
    expect(homepageDefaults.heroBadge).toContain(siteConfig.cityName);
    expect(homepageDefaults.heroTitle).toBe(`「${siteConfig.catchphrase}」`);
    expect(homepageDefaults.councilTitle).toBe(
      siteConfig.interviewTone.homeAgendaHeading
    );
    expect(homepageDefaults.aboutBadge).toBe("{siteName}とは");
    expect(homepageDefaults.siteBrandName).toBe(siteConfig.brandName);
  });
  it("旧データの siteTitle はサイト名として読み替え、「＠自治体名」は取り除く", () => {
    const { siteBrandName: _omit, ...rest } = homepageDefaults;
    const parsed = parseHomepageContent({
      ...rest,
      siteTitle: "みらい議会＠由布市",
    });
    expect(parsed.siteBrandName).toBe("みらい議会");
    expect(
      parseHomepageContent({ ...homepageDefaults, siteBrandName: "ほげ@町" })
        .siteBrandName
    ).toBe("ほげ");
  });
  it("builds fields for another municipality and keeps them parseable", () => {
    const fields = createHomepageFields({
      brandName: "みらいぎかいっち",
      cityName: "△△町",
      councilName: "△△町議会",
      catchphrase: "△△町議会、いま何してる？",
      subCatchphrase: "むずかしい議会をわかりやすく。",
      homeAgendaHeading: "議会で話し合われていること",
      session: {
        name: "令和9年第1回定例会",
        startDate: "2027-03-01",
        endDate: "2027-03-15",
      },
    });
    expect(fields.heroBadge.value).toBe("△△町の暮らしとつながる議会情報");
    expect(fields.heroTitle.value).toBe("「△△町議会、いま何してる？」");
    expect(fields.cityTitle.section).toBe("△△町紹介");
    expect(fields.sessionStatusName.value).toBe("令和9年第1回定例会");
    const content = Object.fromEntries(
      Object.entries(fields).map(([key, field]) => [key, field.value])
    );
    expect(parseHomepageContent(content)).toEqual(content);
    expect(Object.values(content).join("")).not.toContain("大分");
  });
  it("trims input and preserves intentional body line breaks", () => {
    expect(
      parseHomepageContent({ ...homepageDefaults, aboutHeadline: " a\nb " })
        .aboutHeadline
    ).toBe("a\nb");
  });
  it.each([
    null,
    [],
    { ...homepageDefaults, extra: "x" },
    { ...homepageDefaults, heroTitle: 1 },
    { ...homepageDefaults, heroTitle: "" },
    { ...homepageDefaults, heroTitle: "x".repeat(201) },
    { ...homepageDefaults, cityDescription: "x".repeat(5001) },
    { ...homepageDefaults, sessionStatusStartDate: "2026/11/30" },
    { ...homepageDefaults, sessionStatusStartDate: "2026-1-1" },
  ])("rejects malformed or unknown-keyed values", (input) => {
    expect(() => parseHomepageContent(input)).toThrow();
  });
  it("画像欄を空にすると標準画像に戻す", () => {
    const result = parseHomepageContent({
      ...homepageDefaults,
      heroImage: "",
    });
    expect(result.heroImage).toBe(homepageDefaults.heroImage);
  });
  it("会期の初期値は空で、空のままでも保存でき、トップには「次回定例会未定」と出る", () => {
    expect(homepageDefaults.sessionStatusName).toBe("");
    expect(homepageDefaults.sessionStatusStartDate).toBe("");
    const parsed = parseHomepageContent({
      ...homepageDefaults,
      sessionStatusName: "",
      sessionStatusStartDate: "",
      sessionStatusEndDate: "",
    });
    expect(resolveCouncilActivityStatus(parsed).label).toBe(
      "閉会中（次回定例会未定）"
    );
    expect(() =>
      parseHomepageContent({
        ...homepageDefaults,
        sessionStatusStartDate: "2026/11/30",
      })
    ).toThrow();
  });
  it("「まちの紹介」の表示スイッチは既定で表示、true/false 以外は受け付けない", () => {
    expect(homepageDefaults.citySectionVisible).toBe("true");
    expect(isCitySectionVisible(homepageDefaults)).toBe(true);
    const hidden = parseHomepageContent({
      ...homepageDefaults,
      citySectionVisible: "false",
    });
    expect(hidden.citySectionVisible).toBe("false");
    expect(isCitySectionVisible(hidden)).toBe(false);
    // 空欄や古いデータ（項目なし）は「表示」のまま
    expect(
      parseHomepageContent({ ...homepageDefaults, citySectionVisible: "" })
        .citySectionVisible
    ).toBe("true");
    const { citySectionVisible: _removed, ...old } = homepageDefaults;
    expect(isCitySectionVisible(parseHomepageContent(old))).toBe(true);
    expect(() =>
      parseHomepageContent({ ...homepageDefaults, citySectionVisible: "no" })
    ).toThrow();
  });
  it("花と木は管理画面で別セクションになり、個別に表示・非表示を切り替えられる", () => {
    expect(homepageFields.flowerTitle.section).not.toBe(
      homepageFields.cityTitle.section
    );
    expect(homepageFields.treeTitle.section).not.toBe(
      homepageFields.cityTitle.section
    );
    expect(homepageFields.flowerTitle.section).not.toBe(
      homepageFields.treeTitle.section
    );

    expect(homepageDefaults.flowerVisible).toBe("true");
    expect(homepageDefaults.treeVisible).toBe("true");
    expect(isFlowerVisible(homepageDefaults)).toBe(true);
    expect(isTreeVisible(homepageDefaults)).toBe(true);

    const treeHidden = parseHomepageContent({
      ...homepageDefaults,
      treeVisible: "false",
    });
    expect(isFlowerVisible(treeHidden)).toBe(true);
    expect(isTreeVisible(treeHidden)).toBe(false);

    const flowerHidden = parseHomepageContent({
      ...homepageDefaults,
      flowerVisible: "false",
    });
    expect(isFlowerVisible(flowerHidden)).toBe(false);
    expect(isTreeVisible(flowerHidden)).toBe(true);

    // 空欄や古いデータ（項目なし）は「表示」のまま
    expect(
      parseHomepageContent({ ...homepageDefaults, flowerVisible: "", treeVisible: "" })
        .treeVisible
    ).toBe("true");
    const { flowerVisible: _f, treeVisible: _t, ...old } = homepageDefaults;
    const parsedOld = parseHomepageContent(old);
    expect(isFlowerVisible(parsedOld)).toBe(true);
    expect(isTreeVisible(parsedOld)).toBe(true);

    expect(() =>
      parseHomepageContent({ ...homepageDefaults, treeVisible: "no" })
    ).toThrow();
    expect(() =>
      parseHomepageContent({ ...homepageDefaults, flowerVisible: "no" })
    ).toThrow();
  });
  it("「首長・議員紹介」の表示スイッチは既定で表示、true/false 以外は受け付けない", () => {
    expect(homepageDefaults.politiciansVisible).toBe("true");
    expect(isPoliticiansVisible(homepageDefaults)).toBe(true);
    const hidden = parseHomepageContent({
      ...homepageDefaults,
      politiciansVisible: "false",
    });
    expect(isPoliticiansVisible(hidden)).toBe(false);
    expect(
      parseHomepageContent({ ...homepageDefaults, politiciansVisible: "" })
        .politiciansVisible
    ).toBe("true");
    const { politiciansVisible: _removed, ...old } = homepageDefaults;
    expect(isPoliticiansVisible(parseHomepageContent(old))).toBe(true);
    expect(() =>
      parseHomepageContent({ ...homepageDefaults, politiciansVisible: "no" })
    ).toThrow();
  });
  it("アイコン・共有画像・運営者・議会URLの既定値があり、リンクは空欄にできる", () => {
    expect(homepageDefaults.siteIcon).toBeTruthy();
    expect(homepageDefaults.ogpImage).toBeTruthy();
    expect(homepageDefaults.operatorName).toBeTruthy();
    const parsed = parseHomepageContent({
      ...homepageDefaults,
      siteIcon: "",
      operatorContactUrl: "",
      councilBaseUrl: "https://www.example.lg.jp/",
    });
    expect(parsed.siteIcon).toBe(homepageDefaults.siteIcon);
    expect(parsed.operatorContactUrl).toBe("");
    expect(parsed.councilBaseUrl).toBe("https://www.example.lg.jp/");
    expect(() =>
      parseHomepageContent({ ...homepageDefaults, councilBaseUrl: "javascript:1" })
    ).toThrow();
    expect(() =>
      parseHomepageContent({ ...homepageDefaults, operatorName: "" })
    ).toThrow();
  });
  it("サイト名・シンボル・色の既定値があり、色は #RRGGBB だけ受け付ける", () => {
    expect(homepageDefaults.siteBrandName).toBeTruthy();
    expect(homepageDefaults.siteSymbol).toBe("/illustrations/site-symbol.svg");
    expect(
      parseHomepageContent({ ...homepageDefaults, brandColor: "#2266cc" })
        .brandColor
    ).toBe("#2266cc");
    expect(
      parseHomepageContent({ ...homepageDefaults, brandColor: "" }).brandColor
    ).toBe(homepageDefaults.brandColor);
    expect(() =>
      parseHomepageContent({ ...homepageDefaults, brandColor: "blue" })
    ).toThrow();
  });
  it("accepts empty object (old DB data) and fills defaults for missing fields", () => {
    const result = parseHomepageContent({});
    expect(result).toEqual(homepageDefaults);
  });
  it("accepts partial old DB data (45 fields) and fills new fields with defaults", () => {
    // sessionStatus* フィールドが存在しない古いDBデータを模擬
    const oldData = { ...homepageDefaults } as Record<string, string>;
    delete oldData["sessionStatusName"];
    delete oldData["sessionStatusStartDate"];
    delete oldData["sessionStatusEndDate"];
    delete oldData["sessionStatusCustomText"];
    const result = parseHomepageContent(oldData);
    expect(result.sessionStatusName).toBe(
      homepageDefaults.sessionStatusName
    );
    expect(result.sessionStatusStartDate).toBe(
      homepageDefaults.sessionStatusStartDate
    );
  });
  it.each([
    "javascript:alert(1)",
    "//evil.example",
    "/\\evil.example",
    "https://user:pass@example.com",
    "http://example.com",
    "https:example.com",
    "https:///example.com",
    "/a\nb",
    "data:image/svg+xml,test",
  ])("rejects unsafe URLs: %s", (url) => {
    expect(isHomepageUrl(url)).toBe(false);
    expect(() =>
      parseHomepageContent({ ...homepageDefaults, topicsUrl: url })
    ).toThrow();
  });
  it.each([
    "/topics",
    "/sessions/a/questions?x=1#top",
    "https://example.com/image.png",
  ])("accepts safe URLs: %s", (url) => {
    expect(isHomepageUrl(url)).toBe(true);
  });
  it("keeps the automatic latest question link unless explicitly overridden", () => {
    expect(homepageGuide(homepageDefaults, "questions", "r8").url).toBe(
      "/sessions/r8/questions"
    );
    expect(
      homepageGuide(
        { ...homepageDefaults, questionsUrl: "/committees" },
        "questions",
        "r8"
      ).url
    ).toBe("/committees");
    expect(homepageGuide(homepageDefaults, "questions").url).toBe("");
  });
  it("returns budget link when set, and empty when unset", () => {
    expect(homepageGuide(homepageDefaults, "budget").url).toBe("");
    expect(
      homepageGuide(
        { ...homepageDefaults, budgetUrl: "/budget" },
        "budget"
      ).url
    ).toBe("/budget");
    expect(
      homepageGuide(
        { ...homepageDefaults, budgetUrl: "https://example.com/budget" },
        "budget"
      ).url
    ).toBe("https://example.com/budget");
  });
  it("validates optimistic concurrency revisions", () => {
    expect(parseHomepageRevision(0)).toBe(0);
    expect(parseHomepageRevision(2)).toBe(2);
    for (const value of [-1, 0.1, "1", null, Infinity])
      expect(() => parseHomepageRevision(value)).toThrow();
    expect(homepageGuide(homepageDefaults, "committees").title).toBe(
      "本会議・委員会"
    );
    const plenaryOnlyContent = parseHomepageContent({
      ...homepageDefaults,
      plenaryOnlyMinutes: "true",
    });
    expect(isPlenaryOnlyMinutes(homepageDefaults)).toBe(false);
    expect(isPlenaryOnlyMinutes(plenaryOnlyContent)).toBe(true);
    expect(homepageGuide(plenaryOnlyContent, "committees").title).toBe(
      "定例会・臨時会"
    );
    expect(
      homepageGuide(
        { ...plenaryOnlyContent, committeesTitle: "独自タイトル" },
        "committees"
      ).title
    ).toBe("独自タイトル");
  });
});
