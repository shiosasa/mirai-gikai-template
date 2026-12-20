import type { Database } from "@mirai-gikai/supabase";
import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache-tags";
import {
  findPublicInterviewConfigByBillId,
  findPublicInterviewConfigByElectionId,
} from "../repositories/interview-config-repository";

export type InterviewConfig =
  Database["public"]["Tables"]["interview_configs"]["Row"];

export async function getInterviewConfig(
  billId: string
): Promise<InterviewConfig | null> {
  return _getCachedInterviewConfig(billId);
}

const _getCachedInterviewConfig = unstable_cache(
  async (billId: string): Promise<InterviewConfig | null> => {
    const { data, error } = await findPublicInterviewConfigByBillId(billId);

    if (error) {
      // レコードが存在しない場合はnullを返す（エラーではない）
      if (error.code === "PGRST116") {
        return null;
      }
      console.error("Failed to fetch interview config:", error);
      return null;
    }

    return data;
  },
  ["interview-config"],
  {
    revalidate: 600, // 10分（600秒）
    tags: [CACHE_TAGS.INTERVIEW_CONFIGS],
  }
);

export async function getInterviewConfigByElectionId(
  electionId: string
): Promise<InterviewConfig | null> {
  return _getCachedInterviewConfigByElectionId(electionId);
}

const _getCachedInterviewConfigByElectionId = unstable_cache(
  async (electionId: string): Promise<InterviewConfig | null> => {
    const { data, error } =
      await findPublicInterviewConfigByElectionId(electionId);

    if (error) {
      if (error.code === "PGRST116") {
        return null;
      }
      console.error("Failed to fetch election interview config:", error);
      return null;
    }

    return data;
  },
  ["interview-config-by-election"],
  {
    revalidate: 600,
    tags: [CACHE_TAGS.INTERVIEW_CONFIGS, CACHE_TAGS.ELECTIONS],
  }
);
