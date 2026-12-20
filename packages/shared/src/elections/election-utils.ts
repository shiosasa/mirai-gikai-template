import {
  DEFAULT_ELECTION_ISSUE_FIELDS,
  ELECTION_CANDIDATE_STATUSES,
  ELECTION_CONTACT_STATUSES,
  ELECTION_RESULTS,
  ELECTION_RESULT_LABELS,
  ELECTION_SOCIAL_TYPES,
  ELECTION_SOURCE_CATEGORIES,
  ELECTION_SOURCE_CATEGORY_LABELS,
  type ElectionCandidateStatus,
  type ElectionContactStatus,
  type ElectionIssueField,
  type ElectionResult,
  type ElectionSocialType,
  type ElectionSourceCategory,
} from "./election-constants";

export type ElectionSocialLink = {
  type: ElectionSocialType;
  url: string;
  label?: string;
};

export type ElectionPressSource = {
  title: string;
  url: string;
  date?: string;
};

export type ElectionSettingRecord = {
  id: string;
  slug: string;
  title: string;
  is_published: boolean;
  show_on_top: boolean;
  notice_date: string | null;
  early_voting_start: string | null;
  early_voting_end: string | null;
  voting_date: string | null;
  policy_note: string;
  issue_fields: ElectionIssueField[];
  created_at: string;
  updated_at: string;
};

export type ElectionCandidateRecord = {
  id: string;
  election_id: string;
  election_slug: string;
  district: string | null;
  name: string;
  kana: string;
  age: number | null;
  status: ElectionCandidateStatus;
  party_support: string;
  profile_summary: string;
  policy_tags: string[];
  avatar_url: string | null;
  social_links: ElectionSocialLink[];
  source_category: ElectionSourceCategory;
  gazette_url: string | null;
  gazette_published_at: string | null;
  press_summary: string;
  press_sources: ElectionPressSource[];
  is_ai_summarized: boolean;
  issue_answers: Record<string, string>;
  contact_status: ElectionContactStatus;
  direct_headline: string;
  direct_answers: Record<string, string>;
  answered_at: string | null;
  official_url: string | null;
  sns_url: string | null;
  source_note: string | null;
  election_result: ElectionResult;
  vote_count: number | null;
  is_published: boolean;
  created_at: string;
  updated_at: string;
};

/**
 * JST（日本標準時）での当日 YYYY-MM-DD を返す。
 */
export function getTodayJstDateString(now: Date = new Date()): string {
  const jstMs = now.getTime() + 9 * 60 * 60 * 1000;
  return new Date(jstMs).toISOString().slice(0, 10);
}

/**
 * 告示日とJST当日から「立候補予定者」または「立候補者」を返す。
 */
export function getCandidateTermByNoticeDate(
  noticeDate: string | null | undefined,
  todayJst: string = getTodayJstDateString()
): "立候補予定者" | "立候補者" {
  if (!noticeDate) return "立候補予定者";
  return todayJst < noticeDate ? "立候補予定者" : "立候補者";
}

/**
 * 開票結果区分を安全に正規化する（「落選」などの不正値は "none"）。
 */
export function normalizeElectionResult(value: unknown): ElectionResult {
  if (
    typeof value === "string" &&
    (ELECTION_RESULTS as readonly string[]).includes(value)
  ) {
    return value as ElectionResult;
  }
  return "none";
}

/**
 * 開票結果バッジ表示用ラベルを返す。"none" の場合は null。
 */
export function getElectionResultBadgeLabel(value: unknown): string | null {
  const normalized = normalizeElectionResult(value);
  if (normalized === "none") return null;
  return ELECTION_RESULT_LABELS[normalized];
}

/**
 * 得票数を非負整数または null に正規化する。
 */
export function normalizeVoteCount(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const num = typeof value === "number" ? value : Number(String(value).trim());
  if (!Number.isFinite(num) || num < 0) return null;
  return Math.floor(num);
}

/**
 * 得票数を「123,456票」形式に整形する。未設定時は null。
 */
export function formatVoteCountJa(
  voteCount: number | null | undefined
): string | null {
  const normalized = normalizeVoteCount(voteCount);
  if (normalized === null) return null;
  return `${normalized.toLocaleString("ja-JP")}票`;
}

/**
 * 候補者をふりがな（空なら氏名）の五十音順で非破壊ソートする。
 */
export function sortCandidatesByKana<
  T extends { kana?: string | null; name: string },
>(candidates: readonly T[]): T[] {
  return [...candidates].sort((a, b) => {
    const keyA = (a.kana?.trim() || a.name).normalize("NFKC");
    const keyB = (b.kana?.trim() || b.name).normalize("NFKC");
    return keyA.localeCompare(keyB, "ja");
  });
}

/**
 * 候補者配列から重複のない選挙区一覧を抽出する。
 */
export function extractDistinctDistricts(
  candidates: ReadonlyArray<{ district?: string | null }>
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const c of candidates) {
    const d = c.district?.trim();
    if (d && !seen.has(d)) {
      seen.add(d);
      result.push(d);
    }
  }
  return result;
}

/**
 * 指定された選挙区で候補者を絞り込む（null/空/"all" は全件）。
 */
export function filterCandidatesByDistrict<
  T extends { district?: string | null },
>(candidates: readonly T[], district: string | null | undefined): T[] {
  if (!district || district === "all") return [...candidates];
  return candidates.filter((c) => (c.district?.trim() ?? "") === district);
}

/**
 * http:// または https:// の安全なURLかを検証する。
 */
export function isValidHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return false;
    }
    return !parsed.username && !parsed.password;
  } catch {
    return false;
  }
}

/**
 * 任意URLをトリム・検証して正規化する（空や不正URLは null）。
 */
export function normalizeOptionalUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return isValidHttpUrl(trimmed) ? trimmed : null;
}

export function normalizeCandidateStatus(
  value: unknown
): ElectionCandidateStatus {
  if (
    typeof value === "string" &&
    (ELECTION_CANDIDATE_STATUSES as readonly string[]).includes(value)
  ) {
    return value as ElectionCandidateStatus;
  }
  return "新人";
}

export function normalizeContactStatus(
  value: unknown
): ElectionContactStatus {
  if (
    typeof value === "string" &&
    (ELECTION_CONTACT_STATUSES as readonly string[]).includes(value)
  ) {
    return value as ElectionContactStatus;
  }
  return "未依頼";
}

export function normalizeSourceCategory(
  value: unknown
): ElectionSourceCategory {
  if (
    typeof value === "string" &&
    (ELECTION_SOURCE_CATEGORIES as readonly string[]).includes(value)
  ) {
    return value as ElectionSourceCategory;
  }
  return "press";
}

export function getPressSourceDisplayLabel(
  sourceCategory: ElectionSourceCategory
): string {
  return ELECTION_SOURCE_CATEGORY_LABELS[sourceCategory];
}

/**
 * 争点フィールド配列を正規化する。
 */
export function normalizeIssueFields(raw: unknown): ElectionIssueField[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: ElectionIssueField[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const key =
      typeof (item as { key?: unknown }).key === "string"
        ? (item as { key: string }).key.trim()
        : "";
    const label =
      typeof (item as { label?: unknown }).label === "string"
        ? (item as { label: string }).label.trim()
        : "";
    if (!key || !label || seen.has(key)) continue;
    seen.add(key);
    result.push({ key, label });
  }
  return result;
}

/**
 * 設定済みの争点配列が空ならデフォルト4分野を返す。
 */
export function resolveEffectiveIssueFields(
  issueFields: unknown
): ElectionIssueField[] {
  const normalized = normalizeIssueFields(issueFields);
  return normalized.length > 0
    ? normalized
    : [...DEFAULT_ELECTION_ISSUE_FIELDS];
}

/**
 * SNSリンク配列を正規化する。
 */
export function normalizeSocialLinks(raw: unknown): ElectionSocialLink[] {
  if (!Array.isArray(raw)) return [];
  const result: ElectionSocialLink[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const typeRaw = (item as { type?: unknown }).type;
    const url = normalizeOptionalUrl((item as { url?: unknown }).url);
    const labelRaw = (item as { label?: unknown }).label;
    if (
      typeof typeRaw !== "string" ||
      !(ELECTION_SOCIAL_TYPES as readonly string[]).includes(typeRaw) ||
      !url
    ) {
      continue;
    }
    const label =
      typeof labelRaw === "string" && labelRaw.trim()
        ? labelRaw.trim()
        : undefined;
    result.push({
      type: typeRaw as ElectionSocialType,
      url,
      ...(label ? { label } : {}),
    });
  }
  return result;
}

/**
 * 出典リンク配列を正規化する。
 */
export function normalizePressSources(raw: unknown): ElectionPressSource[] {
  if (!Array.isArray(raw)) return [];
  const result: ElectionPressSource[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const titleRaw = (item as { title?: unknown }).title;
    const url = normalizeOptionalUrl((item as { url?: unknown }).url);
    const dateRaw = (item as { date?: unknown }).date;
    if (typeof titleRaw !== "string" || !titleRaw.trim() || !url) continue;
    const date =
      typeof dateRaw === "string" && dateRaw.trim()
        ? dateRaw.trim()
        : undefined;
    result.push({
      title: titleRaw.trim(),
      url,
      ...(date ? { date } : {}),
    });
  }
  return result;
}

/**
 * 争点別・質問別の回答マップ（Record<string, string>）を正規化する。
 */
export function normalizeStringRecord(raw: unknown): Record<string, string> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const result: Record<string, string> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === "string") {
      const trimmed = v.trim();
      if (trimmed) result[k] = trimmed;
    }
  }
  return result;
}

const WEEKDAYS_JA = ["日", "月", "火", "水", "木", "金", "土"] as const;

/**
 * YYYY-MM-DD を「2026年4月12日（日）」形式に整形する。
 */
export function formatDateWithWeekdayJa(
  dateStr: string | null | undefined
): string {
  if (!dateStr) return "";
  const match = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return dateStr;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (
    Number.isNaN(utc.getTime()) ||
    utc.getUTCFullYear() !== year ||
    utc.getUTCMonth() !== month - 1 ||
    utc.getUTCDate() !== day
  ) {
    return dateStr;
  }
  const weekday = WEEKDAYS_JA[utc.getUTCDay()];
  return `${year}年${month}月${day}日（${weekday}）`;
}

/**
 * トップページに選挙特設バナーを表示すべきかを判定する。
 */
export function shouldShowElectionOnTop(setting: {
  is_published?: boolean | null;
  show_on_top?: boolean | null;
}): boolean {
  return Boolean(setting.is_published) && Boolean(setting.show_on_top);
}

/**
 * 1名以上に開票結果（「設定なし」以外）が設定されているかを判定する。
 */
export function hasAnyElectionResult(
  candidates: ReadonlyArray<{ election_result?: unknown }>
): boolean {
  return candidates.some((c) => normalizeElectionResult(c.election_result) !== "none");
}
