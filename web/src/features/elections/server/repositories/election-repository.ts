import "server-only";
import {
  type ElectionCandidateRecord,
  type ElectionSettingRecord,
  normalizeCandidateStatus,
  normalizeContactStatus,
  normalizeElectionResult,
  normalizeIssueFields,
  normalizePressSources,
  normalizeSocialLinks,
  normalizeSourceCategory,
  normalizeStringRecord,
  normalizeVoteCount,
  shouldShowElectionOnTop,
  sortCandidatesByKana,
} from "@mirai-gikai/shared/elections/election-utils";
import { createAdminClient } from "@mirai-gikai/supabase";
import type { TopicVoice } from "@/features/bills/shared/types";
import { groupTopicVoicesByBillId } from "@/features/bills/shared/utils/group-topic-voices";

function isMissingTableError(error: { code?: string | null }): boolean {
  return error.code === "42P01" || error.code === "PGRST205";
}

function mapSetting(row: Record<string, unknown>): ElectionSettingRecord {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    is_published: Boolean(row.is_published),
    show_on_top: Boolean(row.show_on_top),
    notice_date: (row.notice_date as string | null) ?? null,
    early_voting_start: (row.early_voting_start as string | null) ?? null,
    early_voting_end: (row.early_voting_end as string | null) ?? null,
    voting_date: (row.voting_date as string | null) ?? null,
    policy_note: String(row.policy_note ?? ""),
    issue_fields: normalizeIssueFields(row.issue_fields),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapCandidate(row: Record<string, unknown>): ElectionCandidateRecord {
  return {
    id: String(row.id),
    election_id: String(row.election_id),
    election_slug: String(row.election_slug),
    district: (row.district as string | null) ?? null,
    name: String(row.name),
    kana: String(row.kana ?? ""),
    age: typeof row.age === "number" ? row.age : null,
    status: normalizeCandidateStatus(row.status),
    party_support: String(row.party_support ?? ""),
    profile_summary: String(row.profile_summary ?? ""),
    policy_tags: Array.isArray(row.policy_tags)
      ? row.policy_tags.filter((t): t is string => typeof t === "string")
      : [],
    avatar_url: (row.avatar_url as string | null) ?? null,
    social_links: normalizeSocialLinks(row.social_links),
    source_category: normalizeSourceCategory(row.source_category),
    gazette_url: (row.gazette_url as string | null) ?? null,
    gazette_published_at: (row.gazette_published_at as string | null) ?? null,
    press_summary: String(row.press_summary ?? ""),
    press_sources: normalizePressSources(row.press_sources),
    is_ai_summarized: Boolean(row.is_ai_summarized),
    issue_answers: normalizeStringRecord(row.issue_answers),
    contact_status: normalizeContactStatus(row.contact_status),
    direct_headline: String(row.direct_headline ?? ""),
    direct_answers: normalizeStringRecord(row.direct_answers),
    answered_at: (row.answered_at as string | null) ?? null,
    official_url: (row.official_url as string | null) ?? null,
    sns_url: (row.sns_url as string | null) ?? null,
    source_note: (row.source_note as string | null) ?? null,
    election_result: normalizeElectionResult(row.election_result),
    vote_count: normalizeVoteCount(row.vote_count),
    is_published: Boolean(row.is_published),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function findTopElectionBanner(): Promise<ElectionSettingRecord | null> {
  const { data, error } = await createAdminClient()
    .from("election_settings")
    .select("*")
    .eq("is_published", true)
    .eq("show_on_top", true)
    .order("updated_at", { ascending: false })
    .limit(1);

  if (error) {
    if (isMissingTableError(error)) return null;
    console.error("Failed to load top election banner:", error);
    return null;
  }

  const row = data?.[0];
  if (!row) return null;
  const mapped = mapSetting(row as unknown as Record<string, unknown>);
  return shouldShowElectionOnTop(mapped) ? mapped : null;
}

export async function findElectionBySlug(slug: string): Promise<{
  setting: ElectionSettingRecord | null;
  candidates: ElectionCandidateRecord[];
  hasPublicInterview: boolean;
  voices: TopicVoice[];
}> {
  const db = createAdminClient();
  const { data: settingRow, error: settingError } = await db
    .from("election_settings")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (settingError) {
    if (isMissingTableError(settingError)) {
      return {
        setting: null,
        candidates: [],
        hasPublicInterview: false,
        voices: [],
      };
    }
    throw new Error(`選挙設定を取得できませんでした: ${settingError.message}`);
  }
  if (!settingRow) {
    return {
      setting: null,
      candidates: [],
      hasPublicInterview: false,
      voices: [],
    };
  }

  const setting = mapSetting(settingRow as unknown as Record<string, unknown>);
  if (!setting.is_published) {
    return {
      setting,
      candidates: [],
      hasPublicInterview: false,
      voices: [],
    };
  }

  const [candidatesResult, interviewConfigResult, voicesResult] =
    await Promise.all([
      db
        .from("election_candidates")
        .select("*")
        .eq("election_id", setting.id)
        .eq("is_published", true),
      db
        .from("interview_configs")
        .select("id")
        .eq("election_id", setting.id)
        .eq("status", "public")
        .maybeSingle(),
      db
        .from("interview_report")
        .select(
          "id, stance, role, role_title, municipality_connection, summary, topic_voice_featured_at, interview_sessions!inner(interview_configs!inner(election_id))"
        )
        .not("topic_voice_featured_at", "is", null)
        .eq("is_public_by_admin", true)
        .eq("is_public_by_user", true)
        .eq("interview_sessions.interview_configs.election_id", setting.id)
        .order("topic_voice_featured_at", { ascending: false }),
    ]);

  if (candidatesResult.error) {
    throw new Error(
      `候補者一覧を取得できませんでした: ${candidatesResult.error.message}`
    );
  }

  const voices: TopicVoice[] =
    voicesResult.error || !voicesResult.data
      ? []
      : (groupTopicVoicesByBillId(
          voicesResult.data.flatMap((report) => {
            if (!report.topic_voice_featured_at) {
              return [];
            }
            return [
              {
                id: report.id,
                billId: setting.id,
                stance: report.stance,
                role: report.role,
                roleTitle: report.role_title,
                municipalityConnection: report.municipality_connection,
                summary: report.summary,
                featuredAt: report.topic_voice_featured_at,
              },
            ];
          }),
          Number.POSITIVE_INFINITY
        ).get(setting.id) ?? []);

  return {
    setting,
    candidates: sortCandidatesByKana(
      (candidatesResult.data ?? []).map((row) =>
        mapCandidate(row as unknown as Record<string, unknown>)
      )
    ),
    hasPublicInterview: Boolean(
      !interviewConfigResult.error && interviewConfigResult.data
    ),
    voices,
  };
}

export async function findElectionCandidateById(
  slug: string,
  candidateId: string
): Promise<{
  setting: ElectionSettingRecord | null;
  candidate: ElectionCandidateRecord | null;
}> {
  const db = createAdminClient();
  const { data: settingRow, error: settingError } = await db
    .from("election_settings")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (settingError || !settingRow) {
    return { setting: null, candidate: null };
  }
  const setting = mapSetting(settingRow as unknown as Record<string, unknown>);
  if (!setting.is_published) {
    return { setting, candidate: null };
  }

  const { data: candidateRow, error: candidateError } = await db
    .from("election_candidates")
    .select("*")
    .eq("id", candidateId)
    .eq("election_id", setting.id)
    .eq("is_published", true)
    .maybeSingle();

  if (candidateError || !candidateRow) {
    return { setting, candidate: null };
  }

  return {
    setting,
    candidate: mapCandidate(candidateRow as unknown as Record<string, unknown>),
  };
}
