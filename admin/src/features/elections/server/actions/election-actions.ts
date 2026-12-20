"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import {
  invalidateWebCache,
  WEB_CACHE_TAGS,
} from "@/lib/utils/cache-invalidation";
import {
  electionCandidateInputSchema,
  electionSettingInputSchema,
} from "../../shared/schemas";
import {
  deleteElectionCandidate,
  listElectionCandidates,
  toggleElectionCandidatePublished,
  upsertElectionCandidate,
  upsertElectionSetting,
} from "../repositories/election-repository";

export async function loadElectionCandidatesAction(electionId: string) {
  await requireAdmin();
  return listElectionCandidates(electionId);
}

export async function saveElectionSettingAction(input: unknown) {
  await requireAdmin();
  const parsed = electionSettingInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join("、"));
  }
  const saved = await upsertElectionSetting(parsed.data);
  revalidatePath("/elections");
  await invalidateWebCache([WEB_CACHE_TAGS.ELECTIONS, WEB_CACHE_TAGS.HOMEPAGE]);
  return saved;
}

export async function saveElectionCandidateAction(input: unknown) {
  await requireAdmin();
  const parsed = electionCandidateInputSchema.safeParse(input);
  if (!parsed.success) {
    throw new Error(parsed.error.issues.map((i) => i.message).join("、"));
  }
  const saved = await upsertElectionCandidate(parsed.data);
  revalidatePath("/elections");
  await invalidateWebCache([WEB_CACHE_TAGS.ELECTIONS, WEB_CACHE_TAGS.HOMEPAGE]);
  return saved;
}

export async function deleteElectionCandidateAction(id: string) {
  await requireAdmin();
  await deleteElectionCandidate(id);
  revalidatePath("/elections");
  await invalidateWebCache([WEB_CACHE_TAGS.ELECTIONS, WEB_CACHE_TAGS.HOMEPAGE]);
}

export async function toggleElectionCandidatePublishAction(
  id: string,
  isPublished: boolean
) {
  await requireAdmin();
  await toggleElectionCandidatePublished(id, isPublished);
  revalidatePath("/elections");
  await invalidateWebCache([WEB_CACHE_TAGS.ELECTIONS, WEB_CACHE_TAGS.HOMEPAGE]);
}
