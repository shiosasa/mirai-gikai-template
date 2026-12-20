export const ELECTION_CANDIDATE_STATUSES = ["現職", "新人", "元職"] as const;
export type ElectionCandidateStatus =
  (typeof ELECTION_CANDIDATE_STATUSES)[number];

export const ELECTION_CONTACT_STATUSES = [
  "未依頼",
  "依頼中",
  "回答済",
  "回答辞退",
] as const;
export type ElectionContactStatus =
  (typeof ELECTION_CONTACT_STATUSES)[number];

export const ELECTION_SOURCE_CATEGORIES = [
  "press",
  "gazette",
  "hybrid",
] as const;
export type ElectionSourceCategory =
  (typeof ELECTION_SOURCE_CATEGORIES)[number];

export const ELECTION_SOURCE_CATEGORY_LABELS: Record<
  ElectionSourceCategory,
  string
> = {
  press: "報道・公式発信ベース",
  gazette: "選挙公報ベース",
  hybrid: "選挙公報＋報道・公式発信",
};

export const ELECTION_RESULTS = [
  "none",
  "projected",
  "elected",
  "uncontested",
] as const;
export type ElectionResult = (typeof ELECTION_RESULTS)[number];

export const ELECTION_RESULT_LABELS: Record<ElectionResult, string> = {
  none: "設定なし",
  projected: "当確",
  elected: "当選",
  uncontested: "無投票当選",
};

export type ElectionIssueField = {
  key: string;
  label: string;
};

export const DEFAULT_ELECTION_ISSUE_FIELDS: readonly ElectionIssueField[] = [
  { key: "living_welfare", label: "暮らし・福祉" },
  { key: "child_education", label: "子育て・教育" },
  { key: "economy_industry", label: "地域経済・産業" },
  { key: "disaster_safety", label: "防災・安全・まちづくり" },
];

export const ELECTION_SOCIAL_TYPES = [
  "official",
  "x",
  "instagram",
  "youtube",
  "facebook",
  "line",
  "tiktok",
  "note",
  "senkyo",
] as const;
export type ElectionSocialType = (typeof ELECTION_SOCIAL_TYPES)[number];

export const ELECTION_SOCIAL_LABELS: Record<ElectionSocialType, string> = {
  official: "公式HP",
  x: "X（旧Twitter）",
  instagram: "Instagram",
  youtube: "YouTube",
  facebook: "Facebook",
  line: "LINE",
  tiktok: "TikTok",
  note: "note",
  senkyo: "選挙ドットコム",
};

export const ELECTION_DIRECT_QUESTIONS = [
  {
    key: "priority_policy",
    label: "今回の選挙で最も訴えたい重点政策は何ですか？",
  },
  {
    key: "living_issue",
    label: "住民の暮らし・地域課題について、どのように取り組みますか？",
  },
  {
    key: "message_to_voters",
    label: "有権者・住民へのメッセージをお願いします。",
  },
] as const;

export const DEFAULT_ELECTION_POLICY_NOTE = [
  "1. 本特設ページは、特定の候補者や政党を支持・推薦・批判することを目的としたものではありません。",
  "2. 掲載情報は、選挙公報・公式ホームページ・報道発表・本人/事務所からの回答など、確認可能な一次情報に基づき同一基準で整理しています。",
  "3. 候補者の並び順は五十音順（ふりがな昇順）で統一し、カード規格を揃えて掲載しています。",
  "4. 未公表・未確認の項目については推測で補わず「未公表」等と明記しています。内容の訂正・回答送付のご希望は運営窓口までご連絡ください。",
].join("\n");
