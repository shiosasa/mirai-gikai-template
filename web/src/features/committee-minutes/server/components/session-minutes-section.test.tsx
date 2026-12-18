import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SessionMinutesSection } from "./session-minutes-section";

describe("SessionMinutesSection", () => {
  it("shows PDF link and omits full content when show_full_text is false", () => {
    const html = renderToStaticMarkup(
      <SessionMinutesSection
        session={{
          show_full_text: false,
          content: "秘密の本文テキスト",
          pdf_url: "https://example.com/minutes.pdf",
        }}
        councilBaseUrl="https://example.com/council"
      />
    );
    expect(html).not.toContain("秘密の本文テキスト");
    expect(html).toContain('href="https://example.com/minutes.pdf"');
    expect(html).toContain("公式議事録PDFを開く");
  });

  it("shows 公式PDF準備中 when show_full_text is false and pdf_url is missing", () => {
    const html = renderToStaticMarkup(
      <SessionMinutesSection
        session={{
          show_full_text: false,
          content: "非表示の本文",
          pdf_url: null,
        }}
      />
    );
    expect(html).not.toContain("非表示の本文");
    expect(html).toContain("公式PDF準備中");
  });

  it("shows full content when show_full_text is true", () => {
    const html = renderToStaticMarkup(
      <SessionMinutesSection
        session={{
          show_full_text: true,
          content: "公開される議事録本文です。",
          pdf_url: "https://example.com/minutes.pdf",
        }}
      />
    );
    expect(html).toContain("公開される議事録本文です。");
    expect(html).not.toContain("公式議事録PDFを開く");
  });
});
