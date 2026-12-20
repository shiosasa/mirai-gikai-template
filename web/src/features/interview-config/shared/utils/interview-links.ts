/**
 * 議案詳細ページへのリンクを取得
 */
export function getBillDetailLink(
  billId: string,
  previewToken?: string
): string {
  if (previewToken) {
    return `/preview/bills/${billId}?token=${previewToken}`;
  }
  return `/bills/${billId}`;
}

/**
 * インタビューLPページへのリンクを取得
 */
export function getInterviewLPLink(
  billId: string,
  previewToken?: string
): string {
  if (previewToken) {
    return `/preview/bills/${billId}/interview?token=${previewToken}`;
  }
  return `/bills/${billId}/interview`;
}

/**
 * インタビュー情報開示ページへのリンクを取得
 */
export function getInterviewDisclosureLink(
  billId: string,
  previewToken?: string
): string {
  if (previewToken) {
    return `/preview/bills/${billId}/interview/disclosure?token=${previewToken}`;
  }
  return `/bills/${billId}/interview/disclosure`;
}

/**
 * インタビューチャットページへのリンクを取得
 */
export function getInterviewChatLink(
  billId: string,
  previewToken?: string
): string {
  if (previewToken) {
    return `/preview/bills/${billId}/interview/chat?token=${previewToken}`;
  }
  return `/bills/${billId}/interview/chat`;
}

/**
 * 選挙特設ページへのリンクを取得
 */
export function getElectionSpecialLink(slug: string): string {
  return `/elections/${slug}`;
}

/**
 * 選挙インタビューLPページへのリンクを取得
 */
export function getElectionInterviewLPLink(slug: string): string {
  return `/elections/${slug}/interview`;
}

/**
 * 選挙インタビュー情報開示ページへのリンクを取得
 */
export function getElectionInterviewDisclosureLink(slug: string): string {
  return `/elections/${slug}/interview/disclosure`;
}

/**
 * 選挙インタビューチャットページへのリンクを取得
 */
export function getElectionInterviewChatLink(slug: string): string {
  return `/elections/${slug}/interview/chat`;
}

/**
 * 議案・選挙共通のインタビュー関連リンクを解決する
 */
export function resolveInterviewLinks(params: {
  billId?: string | null;
  electionSlug?: string | null;
  previewToken?: string;
}) {
  if (params.electionSlug) {
    return {
      backLink: getElectionSpecialLink(params.electionSlug),
      lpLink: getElectionInterviewLPLink(params.electionSlug),
      disclosureLink: getElectionInterviewDisclosureLink(params.electionSlug),
      chatLink: getElectionInterviewChatLink(params.electionSlug),
    };
  }
  const billId = params.billId ?? "";
  return {
    backLink: getBillDetailLink(billId, params.previewToken),
    lpLink: getInterviewLPLink(billId, params.previewToken),
    disclosureLink: getInterviewDisclosureLink(billId, params.previewToken),
    chatLink: getInterviewChatLink(billId, params.previewToken),
  };
}

/**
 * インタビュー完了レポートページへのリンクを取得
 */
export function getInterviewReportCompleteLink(reportId: string): string {
  return `/report/${reportId}/complete`;
}

/**
 * 公開レポートページへのリンクを取得
 */
export function getPublicReportLink(reportId: string): string {
  return `/report/${reportId}`;
}

/**
 * インタビュー会話ログページへのリンクを取得
 */
export function getInterviewChatLogLink(reportId: string): string {
  return `/report/${reportId}/chat-log`;
}
