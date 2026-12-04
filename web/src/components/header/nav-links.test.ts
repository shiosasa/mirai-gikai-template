import { describe, expect, it } from "vitest";
import { buildHeaderNavLinks } from "./nav-links";

describe("buildHeaderNavLinks", () => {
  it("returns all links by default", () => {
    const links = buildHeaderNavLinks({}, "市長");
    expect(links).toEqual([
      { href: "/", label: "トップページ" },
      { href: "/general-questions", label: "一般質問" },
      { href: "/topics", label: "トピックス" },
      { href: "/committees", label: "本会議・委員会" },
      { href: "/politicians", label: "市長・議員紹介" },
    ]);
  });

  it("excludes items hidden in admin while keeping top page", () => {
    const links = buildHeaderNavLinks(
      {
        showGeneralQuestions: false,
        showTopics: false,
        showCommittees: false,
        showPoliticians: true,
      },
      "知事"
    );
    expect(links).toEqual([
      { href: "/", label: "トップページ" },
      { href: "/politicians", label: "知事・議員紹介" },
    ]);
  });

  it("can hide individual items independently", () => {
    const links = buildHeaderNavLinks(
      {
        showGeneralQuestions: true,
        showTopics: false,
        showCommittees: true,
        showPoliticians: false,
      },
      "町長"
    );
    expect(links).toEqual([
      { href: "/", label: "トップページ" },
      { href: "/general-questions", label: "一般質問" },
      { href: "/committees", label: "本会議・委員会" },
    ]);
  });

  it("uses 定例会・臨時会 label when plenaryOnly is true", () => {
    const links = buildHeaderNavLinks({ plenaryOnly: true }, "市長");
    expect(links).toContainEqual({
      href: "/committees",
      label: "定例会・臨時会",
    });
  });
});
