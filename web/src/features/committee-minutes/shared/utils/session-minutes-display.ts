export type SessionMinutesDisplay =
  | {
      mode: "full_text";
      content: string | null;
    }
  | {
      mode: "pdf";
      pdfUrl: string | null;
    };

/**
 * 外部リンクとして安全な http / https URL のみを許可し、資格情報付きや不正URLは null を返す。
 */
export function normalizeExternalHttpUrl(
  rawUrl?: string | null
): string | null {
  if (typeof rawUrl !== "string") return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

/**
 * 議事録セッションの公開表示モード（全文表示 or PDFリンク）を解決する純粋関数。
 */
export function resolveSessionMinutesDisplay(input: {
  show_full_text?: boolean | null;
  content?: string | null;
  pdf_url?: string | null;
}): SessionMinutesDisplay {
  if (input.show_full_text === true) {
    const trimmed = input.content?.trim();
    return {
      mode: "full_text",
      content:
        typeof input.content === "string" && trimmed ? input.content : null,
    };
  }
  return {
    mode: "pdf",
    pdfUrl: normalizeExternalHttpUrl(input.pdf_url),
  };
}
