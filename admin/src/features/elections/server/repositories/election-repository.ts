import "server-only";
import {
  buildElectionInterviewDefaultQuestions,
  ELECTION_INTERVIEW_DEFAULT_KNOWLEDGE,
} from "@mirai-gikai/shared/elections/election-constants";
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
  sortCandidatesByKana,
} from "@mirai-gikai/shared/elections/election-utils";
import { createAdminClient } from "@mirai-gikai/supabase";
import type { z } from "zod";
import type {
  electionCandidateInputSchema,
  electionSettingInputSchema,
} from "../../shared/schemas";

function mapSettingRow(row: Record<string, unknown>): ElectionSettingRecord {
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

function mapCandidateRow(
  row: Record<string, unknown>
): ElectionCandidateRecord {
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

export async function listElectionSettings(): Promise<ElectionSettingRecord[]> {
  const { data, error } = await createAdminClient()
    .from("election_settings")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) {
    throw new Error(`選挙設定を取得できませんでした: ${error.message}`);
  }
  return (data ?? []).map((row) =>
    mapSettingRow(row as unknown as Record<string, unknown>)
  );
}

export async function upsertElectionSetting(
  input: z.infer<typeof electionSettingInputSchema>
): Promise<ElectionSettingRecord> {
  const db = createAdminClient();
  const payload = {
    slug: input.slug,
    title: input.title,
    is_published: input.is_published,
    show_on_top: input.show_on_top,
    notice_date: input.notice_date ?? null,
    early_voting_start: input.early_voting_start ?? null,
    early_voting_end: input.early_voting_end ?? null,
    voting_date: input.voting_date ?? null,
    policy_note: input.policy_note,
    issue_fields: input.issue_fields,
    updated_at: new Date().toISOString(),
  };

  const query = input.id
    ? db
        .from("election_settings")
        .update(payload)
        .eq("id", input.id)
        .select("*")
        .single()
    : db.from("election_settings").insert(payload).select("*").single();

  const { data, error } = await query;
  if (error || !data) {
    throw new Error(
      `選挙設定の保存に失敗しました: ${error?.message ?? "unknown error"}`
    );
  }
  return mapSettingRow(data as unknown as Record<string, unknown>);
}

export async function listElectionCandidates(
  electionId: string
): Promise<ElectionCandidateRecord[]> {
  const { data, error } = await createAdminClient()
    .from("election_candidates")
    .select("*")
    .eq("election_id", electionId);
  if (error) {
    throw new Error(`候補者一覧を取得できませんでした: ${error.message}`);
  }
  return sortCandidatesByKana(
    (data ?? []).map((row) =>
      mapCandidateRow(row as unknown as Record<string, unknown>)
    )
  );
}

export async function upsertElectionCandidate(
  input: z.infer<typeof electionCandidateInputSchema>
): Promise<ElectionCandidateRecord> {
  const db = createAdminClient();
  const payload = {
    election_id: input.election_id,
    election_slug: input.election_slug,
    district: input.district ?? null,
    name: input.name,
    kana: input.kana,
    age: input.age ?? null,
    status: input.status,
    party_support: input.party_support,
    profile_summary: input.profile_summary,
    policy_tags: input.policy_tags,
    avatar_url: input.avatar_url ?? null,
    social_links: input.social_links,
    source_category: input.source_category,
    gazette_url: input.gazette_url ?? null,
    gazette_published_at: input.gazette_published_at ?? null,
    press_summary: input.press_summary,
    press_sources: input.press_sources,
    is_ai_summarized: input.is_ai_summarized,
    issue_answers: input.issue_answers,
    contact_status: input.contact_status,
    direct_headline: input.direct_headline,
    direct_answers: input.direct_answers,
    answered_at: input.answered_at ?? null,
    official_url: input.official_url ?? null,
    sns_url: input.sns_url ?? null,
    source_note: input.source_note ?? null,
    election_result: input.election_result,
    vote_count: input.vote_count ?? null,
    is_published: input.is_published,
    updated_at: new Date().toISOString(),
  };

  const query = input.id
    ? db
        .from("election_candidates")
        .update(payload)
        .eq("id", input.id)
        .select("*")
        .single()
    : db.from("election_candidates").insert(payload).select("*").single();

  const { data, error } = await query;
  if (error || !data) {
    throw new Error(
      `候補者情報の保存に失敗しました: ${error?.message ?? "unknown error"}`
    );
  }
  return mapCandidateRow(data as unknown as Record<string, unknown>);
}

export async function deleteElectionCandidate(id: string): Promise<void> {
  const { error } = await createAdminClient()
    .from("election_candidates")
    .delete()
    .eq("id", id);
  if (error) {
    throw new Error(`候補者の削除に失敗しました: ${error.message}`);
  }
}

export async function toggleElectionCandidatePublished(
  id: string,
  isPublished: boolean
): Promise<void> {
  const { error } = await createAdminClient()
    .from("election_candidates")
    .update({
      is_published: isPublished,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);
  if (error) {
    throw new Error(`公開状態の切り替えに失敗しました: ${error.message}`);
  }
}

export async function getElectionInterviewStatusMap(): Promise<
  Record<string, "public" | "closed">
> {
  const { data, error } = await createAdminClient()
    .from("interview_configs")
    .select("election_id, status")
    .not("election_id", "is", null);

  if (error || !data) {
    return {};
  }

  const map: Record<string, "public" | "closed"> = {};
  for (const row of data) {
    if (row.election_id) {
      map[row.election_id] = row.status === "public" ? "public" : "closed";
    }
  }
  return map;
}

export async function upsertElectionInterviewStatus(params: {
  electionId: string;
  electionTitle: string;
  status: "public" | "closed";
  cityName: string;
}): Promise<"public" | "closed"> {
  const db = createAdminClient();
  const { data: existing, error: fetchError } = await db
    .from("interview_configs")
    .select("id")
    .eq("election_id", params.electionId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(
      `インタビュー設定の取得に失敗しました: ${fetchError.message}`
    );
  }

  if (existing) {
    const { error: updateError } = await db
      .from("interview_configs")
      .update({ status: params.status })
      .eq("id", existing.id);

    if (updateError) {
      throw new Error(
        `インタビュー公開状態の更新に失敗しました: ${updateError.message}`
      );
    }
    return params.status;
  }

  const { data: created, error: insertError } = await db
    .from("interview_configs")
    .insert({
      bill_id: null,
      election_id: params.electionId,
      name: `${params.electionTitle} 匿名AIインタビュー`,
      mode: "bulk",
      status: params.status,
      estimated_duration: 5,
      knowledge_source: ELECTION_INTERVIEW_DEFAULT_KNOWLEDGE,
      themes: ["選挙・投票への思い", "まちに期待すること"],
    })
    .select("id")
    .single();

  if (insertError || !created) {
    throw new Error(
      `インタビュー設定の作成に失敗しました: ${insertError?.message ?? "unknown error"}`
    );
  }

  const defaultQuestions = buildElectionInterviewDefaultQuestions(
    params.cityName
  );
  const { error: qError } = await db.from("interview_questions").insert(
    defaultQuestions.map((q) => ({
      interview_config_id: created.id,
      question_order: q.question_order,
      question: q.question,
      follow_up_guide: q.follow_up_guide,
      quick_replies: q.quick_replies,
    }))
  );

  if (qError) {
    throw new Error(`初期質問の作成に失敗しました: ${qError.message}`);
  }

  return params.status;
}

export async function findElectionSettingBySlug(
  slug: string
): Promise<ElectionSettingRecord | null> {
  const { data, error } = await createAdminClient()
    .from("election_settings")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    throw new Error(`選挙設定の取得に失敗しました: ${error.message}`);
  }
  return data
    ? mapSettingRow(data as unknown as Record<string, unknown>)
    : null;
}

export async function ensureElectionInterviewConfig(params: {
  electionId: string;
  electionTitle: string;
  cityName: string;
}) {
  const db = createAdminClient();
  let { data: config, error: fetchError } = await db
    .from("interview_configs")
    .select("*")
    .eq("election_id", params.electionId)
    .maybeSingle();

  if (fetchError) {
    throw new Error(
      `インタビュー設定の取得に失敗しました: ${fetchError.message}`
    );
  }

  if (!config) {
    await upsertElectionInterviewStatus({
      electionId: params.electionId,
      electionTitle: params.electionTitle,
      status: "closed",
      cityName: params.cityName,
    });
    const refetch = await db
      .from("interview_configs")
      .select("*")
      .eq("election_id", params.electionId)
      .single();
    if (refetch.error || !refetch.data) {
      throw new Error(
        `インタビュー設定の初期化に失敗しました: ${refetch.error?.message ?? "unknown error"}`
      );
    }
    config = refetch.data;
  }

  const { data: questions, error: qError } = await db
    .from("interview_questions")
    .select("*")
    .eq("interview_config_id", config.id)
    .order("question_order", { ascending: true });

  if (qError) {
    throw new Error(`質問一覧の取得に失敗しました: ${qError.message}`);
  }

  return { config, questions: questions ?? [] };
}

export interface ElectionInterviewReportMessage {
  id: string;
  role: string;
  content: string;
  created_at: string;
}

export interface ElectionInterviewReportItem {
  id: string;
  interview_session_id: string;
  summary: string | null;
  stance: string | null;
  role_title: string | null;
  municipality_connection: string | null;
  is_public_by_user: boolean;
  is_public_by_admin: boolean;
  topic_voice_featured_at: string | null;
  created_at: string;
  nickname: string | null;
  started_at: string;
  completed_at: string | null;
  messages: ElectionInterviewReportMessage[];
}

export async function listElectionInterviewReports(
  electionId: string
): Promise<ElectionInterviewReportItem[]> {
  const db = createAdminClient();
  const { data, error } = await db
    .from("interview_report")
    .select(
      "id, interview_session_id, summary, stance, role_title, municipality_connection, is_public_by_user, is_public_by_admin, topic_voice_featured_at, created_at, interview_sessions!inner(id, nickname, started_at, completed_at, interview_configs!inner(election_id))"
    )
    .eq("interview_sessions.interview_configs.election_id", electionId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(
      `インタビューレポートの取得に失敗しました: ${error.message}`
    );
  }

  const reports = data ?? [];
  if (reports.length === 0) {
    return [];
  }

  const sessionIds = reports.map((r) => r.interview_session_id);
  const { data: msgRows, error: msgError } = await db
    .from("interview_messages")
    .select("id, interview_session_id, role, content, created_at")
    .in("interview_session_id", sessionIds)
    .order("created_at", { ascending: true });

  if (msgError) {
    throw new Error(`会話ログの取得に失敗しました: ${msgError.message}`);
  }

  const messagesBySession = new Map<string, ElectionInterviewReportMessage[]>();
  for (const msg of msgRows ?? []) {
    const list = messagesBySession.get(msg.interview_session_id) ?? [];
    list.push({
      id: msg.id,
      role: msg.role,
      content: msg.content,
      created_at: msg.created_at,
    });
    messagesBySession.set(msg.interview_session_id, list);
  }

  return reports.map((row) => {
    const session = row.interview_sessions as unknown as {
      id: string;
      nickname: string | null;
      started_at: string;
      completed_at: string | null;
    };
    return {
      id: row.id,
      interview_session_id: row.interview_session_id,
      summary: row.summary,
      stance: row.stance,
      role_title: row.role_title,
      municipality_connection: row.municipality_connection,
      is_public_by_user: row.is_public_by_user,
      is_public_by_admin: row.is_public_by_admin,
      topic_voice_featured_at: row.topic_voice_featured_at,
      created_at: row.created_at,
      nickname: session.nickname,
      started_at: session.started_at,
      completed_at: session.completed_at,
      messages: messagesBySession.get(row.interview_session_id) ?? [],
    };
  });
}

export async function updateElectionReportAdminVisibility(
  reportId: string,
  isPublicByAdmin: boolean
): Promise<void> {
  const { error } = await createAdminClient()
    .from("interview_report")
    .update({ is_public_by_admin: isPublicByAdmin })
    .eq("id", reportId);

  if (error) {
    throw new Error(`公開設定の更新に失敗しました: ${error.message}`);
  }
}

export async function updateElectionReportFeaturedVoice(
  reportId: string,
  featured: boolean
): Promise<void> {
  const { error } = await createAdminClient()
    .from("interview_report")
    .update(
      featured
        ? {
            topic_voice_featured_at: new Date().toISOString(),
            is_public_by_admin: true,
          }
        : { topic_voice_featured_at: null }
    )
    .eq("id", reportId);

  if (error) {
    throw new Error(`生の声の掲載設定更新に失敗しました: ${error.message}`);
  }
}
