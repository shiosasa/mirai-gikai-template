import { describe, expect, it } from "vitest";
import {
  normalizeExternalHttpUrl,
  resolveSessionMinutesDisplay,
} from "./session-minutes-display";

describe("normalizeExternalHttpUrl", () => {
  it("accepts http and https URLs and trims whitespace", () => {
    expect(normalizeExternalHttpUrl(" https://example.com/minutes.pdf ")).toBe(
      "https://example.com/minutes.pdf"
    );
    expect(normalizeExternalHttpUrl("http://example.com/a.pdf")).toBe(
      "http://example.com/a.pdf"
    );
  });

  it("rejects empty, javascript, data, or credentialed URLs", () => {
    expect(normalizeExternalHttpUrl("")).toBeNull();
    expect(normalizeExternalHttpUrl(null)).toBeNull();
    expect(normalizeExternalHttpUrl("javascript:alert(1)")).toBeNull();
    expect(normalizeExternalHttpUrl("data:text/html,hi")).toBeNull();
    expect(
      normalizeExternalHttpUrl("https://user:pass@example.com/a.pdf")
    ).toBeNull();
  });
});

describe("resolveSessionMinutesDisplay", () => {
  it("defaults to pdf mode and hides content when show_full_text is false or omitted", () => {
    expect(
      resolveSessionMinutesDisplay({
        show_full_text: false,
        content: "本文全文",
        pdf_url: "https://example.com/doc.pdf",
      })
    ).toEqual({
      mode: "pdf",
      pdfUrl: "https://example.com/doc.pdf",
    });

    expect(
      resolveSessionMinutesDisplay({
        content: "本文全文",
        pdf_url: "javascript:alert(1)",
      })
    ).toEqual({
      mode: "pdf",
      pdfUrl: null,
    });
  });

  it("returns full_text mode only when show_full_text is true", () => {
    expect(
      resolveSessionMinutesDisplay({
        show_full_text: true,
        content: "議事録の本文です。",
        pdf_url: "https://example.com/doc.pdf",
      })
    ).toEqual({
      mode: "full_text",
      content: "議事録の本文です。",
    });

    expect(
      resolveSessionMinutesDisplay({
        show_full_text: true,
        content: "   ",
      })
    ).toEqual({
      mode: "full_text",
      content: null,
    });
  });
});
