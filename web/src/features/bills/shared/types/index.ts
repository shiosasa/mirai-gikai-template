import type { RelatedLink } from "@mirai-gikai/shared/bills/related-links";
import type { Database, Json } from "@mirai-gikai/supabase";

// Database types
export type Bill = Database["public"]["Tables"]["bills"]["Row"];
export type BillInsert = Database["public"]["Tables"]["bills"]["Insert"];
export type BillUpdate = Database["public"]["Tables"]["bills"]["Update"];

export type BillContent =
  Database["public"]["Tables"]["bill_contents"]["Row"] & {
    key_points?: string[];
    reasons?: string | null;
    supporting_arguments?: Json;
    cautious_arguments?: Json;
    target_audience?: string[];
    updates?: Json;
  };
export type BillContentInsert =
  Database["public"]["Tables"]["bill_contents"]["Insert"];
export type BillContentUpdate =
  Database["public"]["Tables"]["bill_contents"]["Update"];

// トピックス記事の裏付けとなる会議・議案への参照（bill_articles.source_refs の要素）
export type TopicSourceRef = {
  session_id: number;
  meeting_id: number;
  meeting_type: "本会議" | "委員会" | string;
  meeting_title: string;
  session_label: string;
  date: string;
  bill_number: string | null;
  bill_name: string | null;
  evidence_quote: string | null;
  detail_bill_id?: string | null;
  detail_topic_id?: string | null;
};

export type BillArticle = Omit<
  Database["public"]["Tables"]["bill_articles"]["Row"],
  "source_refs" | "interview_bill_id" | "related_links"
> & {
  related_links?: RelatedLink[] | null;
  published_date: string | null;
  source_refs?: TopicSourceRef[] | null;
  /** 記事タイトルと同名の公開済み議案の bills.id */
  related_bill_id?: string | null;
  /** 記事と同名の議案に公開中のAIインタビューがある場合、その bills.id */
  interview_bill_id?: string | null;
  /** 管理者が「生の声」に採用したAIインタビュー回答（本人・管理者とも公開済み） */
  voices?: TopicVoice[];
};

// トピックス記事に掲載するAIインタビューの「生の声」
export type TopicVoice = {
  reportId: string;
  municipalityConnectionLabel: string | null;
  stance: string | null;
  roleLabel: string | null;
  summary: string;
};
export type BillArticleInsert =
  Database["public"]["Tables"]["bill_articles"]["Insert"];
export type BillArticleUpdate =
  Database["public"]["Tables"]["bill_articles"]["Update"];

// Enums
export type BillStatusEnum = Database["public"]["Enums"]["bill_status_enum"];
export type StanceTypeEnum = Database["public"]["Enums"]["stance_type_enum"];
export type ArticleCategoryEnum =
  Database["public"]["Enums"]["article_category_enum"];

// mirai_stances テーブルは地方議会DB上には存在しないが、
// stance-styles.ts と関連テストが参照するためローカル型として定義する
export type MiraiStance = {
  id: string;
  bill_id: string;
  type: StanceTypeEnum;
  comment: string | null;
  created_at: string;
  updated_at: string;
};

// 公開ステータス型（議案の公開/非公開を管理）
export type BillPublishStatus = "draft" | "published" | "coming_soon";

// Coming Soon議案の型（最小限の情報のみ）
export type ComingSoonBill = {
  id: string;
  name: string; // 正式名称
  title: string | null; // わかりやすいタイトル（bill_contentsから）
  council_url: string | null;
};

// Combined types for UI
export type FactionStance = {
  id: string;
  stance: StanceTypeEnum;
  comment: string | null;
  faction: {
    id: string;
    name: string;
    display_name: string;
    sort_order: number;
  };
};

export type BillWithStance = Bill & {
  faction_stances?: FactionStance[];
};

export type BillTag = {
  id: string;
  label: string;
};

export type FeaturedTag = {
  id: string;
  label: string;
  priority: number;
};

export type BillWithContent = Bill & {
  bill_content?: BillContent;
  bill_article?: BillArticle;
  faction_stances?: FactionStance[];
  committee_id: string | null;
  tags: BillTag[];
  featured_tag?: FeaturedTag;
  has_interview_config?: boolean;
};

// タグごとにグループ化された議案
export type BillsByTag = {
  tag: BillTag & { description?: string; priority: number };
  bills: BillWithContent[];
};

// ステータスのソート順（DBのstatus_order generated columnと一致させる）
export const BILL_STATUS_ORDER: Record<BillStatusEnum, number> = {
  approved: 0,
  adopted: 0,
  reported: 0,
  partially_adopted: 1,
  rejected: 2,
  plenary_session: 3,
  in_committee: 4,
  submitted: 5,
  preparing: 6,
};

// ステータスを日本語ラベルに変換する関数
export function getBillStatusLabel(status: BillStatusEnum): string {
  switch (status) {
    case "preparing":
      return "準備中";
    case "submitted":
      return "上程済み";
    case "in_committee":
      return "委員会審査中";
    case "plenary_session":
      return "本会議採決中";
    case "approved":
      return "可決";
    case "rejected":
      return "否決";
    case "adopted":
      return "採択";
    case "partially_adopted":
      return "趣旨採択";
    case "reported":
      return "専決処分報告";
    default:
      return status;
  }
}

export const STANCE_LABELS: Record<StanceTypeEnum, string> = {
  for: "賛成",
  against: "反対",
  neutral: "中立",
  conditional_for: "条件付き賛成",
  conditional_against: "条件付き反対",
  considering: "検討中",
  continued_deliberation: "継続審査中",
};
