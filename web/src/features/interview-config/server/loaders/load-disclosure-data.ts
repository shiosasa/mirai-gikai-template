import "server-only";

import type { BillWithContent } from "@/features/bills/shared/types";
import { buildSummarySystemPrompt } from "@/features/interview-session/shared/utils/build-summary-system-prompt";
import { buildBulkModeSystemPrompt } from "@/features/interview-session/shared/utils/interview-logic/bulk-mode";
import { buildLoopModeSystemPrompt } from "@/features/interview-session/shared/utils/interview-logic/loop-mode";
import type { InterviewConfig } from "./get-interview-config";
import { getInterviewQuestions } from "./get-interview-questions";

export interface DisclosureData {
  billId: string | null;
  billName: string;
  electionSlug?: string | null;
  electionTitle?: string | null;
  interviewConfig: InterviewConfig;
  systemPrompt: string;
  summaryPrompt: string;
}

export async function loadDisclosureData(
  bill: BillWithContent | null,
  interviewConfig: NonNullable<InterviewConfig>,
  election?: { slug: string; title: string } | null
): Promise<DisclosureData> {
  const questions = await getInterviewQuestions(interviewConfig.id);

  const mode = interviewConfig.mode ?? "loop";
  const buildSystemPrompt =
    mode === "bulk" ? buildBulkModeSystemPrompt : buildLoopModeSystemPrompt;

  const systemPrompt = buildSystemPrompt({
    bill,
    interviewConfig,
    questions,
    currentStage: "chat",
    askedQuestionIds: new Set(),
    remainingMinutes: null,
  });

  const summaryPrompt = buildSummarySystemPrompt({
    bill,
    interviewConfig,
    messages: [],
  });

  return {
    billId: bill?.id ?? null,
    billName: bill?.name ?? election?.title ?? interviewConfig.name,
    electionSlug: election?.slug ?? null,
    electionTitle: election?.title ?? null,
    interviewConfig,
    systemPrompt,
    summaryPrompt,
  };
}
