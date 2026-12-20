import {
  ELECTION_CANDIDATE_STATUSES,
  ELECTION_CONTACT_STATUSES,
  ELECTION_RESULTS,
  ELECTION_SOCIAL_TYPES,
  ELECTION_SOURCE_CATEGORIES,
} from "@mirai-gikai/shared/elections/election-constants";
import { isValidHttpUrl } from "@mirai-gikai/shared/elections/election-utils";
import { z } from "zod";

const optionalDateSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || /^\d{4}-\d{2}-\d{2}$/.test(v),
    "日付は YYYY-MM-DD 形式で入力してください"
  )
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || isValidHttpUrl(v),
    "http:// または https:// のURLを入力してください"
  )
  .transform((v) => (v === "" ? null : v))
  .nullable()
  .optional();

export const electionIssueFieldSchema = z.object({
  key: z
    .string()
    .trim()
    .min(1, "争点キーを入力してください")
    .max(60)
    .regex(/^[a-zA-Z0-9_-]+$/, "半角英数字・_・- のみ使用できます"),
  label: z.string().trim().min(1, "争点名を入力してください").max(100),
});

export const electionSettingInputSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(1, "スラッグを入力してください")
    .max(100)
    .regex(
      /^[a-z0-9-]+$/,
      "スラッグは半角小文字英数字とハイフンのみ使用できます"
    ),
  title: z.string().trim().min(1, "選挙タイトルを入力してください").max(200),
  is_published: z.boolean().default(false),
  show_on_top: z.boolean().default(false),
  notice_date: optionalDateSchema,
  early_voting_start: optionalDateSchema,
  early_voting_end: optionalDateSchema,
  voting_date: optionalDateSchema,
  policy_note: z.string().max(10000).default(""),
  issue_fields: z.array(electionIssueFieldSchema).default([]),
});

export const electionSocialLinkSchema = z.object({
  type: z.enum(ELECTION_SOCIAL_TYPES),
  url: z
    .string()
    .trim()
    .refine(isValidHttpUrl, "有効な http(s) URL を入力してください"),
  label: z.string().trim().max(80).optional(),
});

export const electionPressSourceSchema = z.object({
  title: z.string().trim().min(1, "出典タイトルを入力してください").max(200),
  url: z
    .string()
    .trim()
    .refine(isValidHttpUrl, "有効な http(s) URL を入力してください"),
  date: z.string().trim().max(40).optional(),
});

export const electionCandidateInputSchema = z.object({
  id: z.string().uuid().optional(),
  election_id: z.string().uuid(),
  election_slug: z.string().trim().min(1),
  district: z
    .string()
    .trim()
    .max(100)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  name: z.string().trim().min(1, "氏名を入力してください").max(100),
  kana: z.string().trim().max(100).default(""),
  age: z
    .union([z.number().int().min(18).max(120), z.null(), z.literal("")])
    .transform((v) => (v === "" ? null : v))
    .optional(),
  status: z.enum(ELECTION_CANDIDATE_STATUSES).default("新人"),
  party_support: z.string().trim().max(200).default(""),
  profile_summary: z.string().max(5000).default(""),
  policy_tags: z.array(z.string().trim().min(1).max(40)).default([]),
  avatar_url: optionalUrlSchema,
  social_links: z.array(electionSocialLinkSchema).default([]),
  source_category: z.enum(ELECTION_SOURCE_CATEGORIES).default("press"),
  gazette_url: optionalUrlSchema,
  gazette_published_at: optionalDateSchema,
  press_summary: z.string().max(10000).default(""),
  press_sources: z.array(electionPressSourceSchema).default([]),
  is_ai_summarized: z.boolean().default(false),
  issue_answers: z.record(z.string(), z.string()).default({}),
  contact_status: z.enum(ELECTION_CONTACT_STATUSES).default("未依頼"),
  direct_headline: z.string().max(500).default(""),
  direct_answers: z.record(z.string(), z.string()).default({}),
  answered_at: optionalDateSchema,
  official_url: optionalUrlSchema,
  sns_url: optionalUrlSchema,
  source_note: z
    .string()
    .trim()
    .max(500)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional(),
  election_result: z.enum(ELECTION_RESULTS).default("none"),
  vote_count: z
    .union([z.number().int().min(0), z.null(), z.literal("")])
    .transform((v) => (v === "" ? null : v))
    .optional(),
  is_published: z.boolean().default(false),
});

export const electionSummarizeRequestSchema = z.object({
  candidateName: z.string().trim().min(1, "候補者名を入力してください"),
  sourceCategory: z.enum(ELECTION_SOURCE_CATEGORIES).default("press"),
  sourceText: z
    .string()
    .trim()
    .min(10, "要約元のテキスト（10文字以上）を入力してください")
    .max(30000),
  issueFields: z.array(electionIssueFieldSchema).default([]),
});
