import "server-only";

import {
  getAuthenticatedUser,
  isSessionOwner,
} from "@/features/interview-session/server/utils/verify-session-ownership";
import type { InterviewMessage } from "@/features/interview-session/shared/types";
import type { InterviewReport } from "../../shared/types";
import {
  findBillWithContentById,
  findMessagesBySessionId,
  findReportWithSessionById,
} from "../repositories/interview-report-repository";

export type ReportWithMessages = {
  report: InterviewReport & {
    bill_id: string | null;
    election_id: string | null;
    election_slug: string | null;
    election_title: string | null;
    session_started_at: string;
    session_completed_at: string | null;
  };
  messages: InterviewMessage[];
  bill: {
    id: string;
    name: string;
    thumbnail_url: string | null;
    bill_content: {
      title: string;
    } | null;
  } | null;
};

/**
 * Fetch report with all messages for the chat log page.
 * Authorization: Accessible if the report is public OR the user is the session owner.
 */
export async function getReportWithMessages(
  reportId: string
): Promise<ReportWithMessages | null> {
  const authResult = await getAuthenticatedUser();
  const userId = authResult.authenticated ? authResult.userId : null;

  let report: Awaited<ReturnType<typeof findReportWithSessionById>>;
  try {
    report = await findReportWithSessionById(reportId);
  } catch (error) {
    console.error("Failed to fetch interview report:", error);
    return null;
  }

  const session = report.interview_sessions as {
    user_id: string;
    started_at: string;
    completed_at: string | null;
    interview_configs: {
      bill_id: string | null;
      election_id: string | null;
      name: string | null;
      election_settings: { id: string; slug: string; title: string } | null;
    } | null;
  } | null;

  if (!session || !session.interview_configs) {
    console.error("Session or config not found for report");
    return null;
  }

  // Authorization check: public OR owner
  const isOwner = userId ? isSessionOwner(session.user_id, userId) : false;
  const isPublic = report.is_public_by_user;

  if (!isPublic && !isOwner) {
    console.error("Unauthorized access to interview report chat log");
    return null;
  }

  // Fetch messages
  let messages: InterviewMessage[];
  try {
    messages = await findMessagesBySessionId(report.interview_session_id);
  } catch (error) {
    console.error("Failed to fetch interview messages:", error);
    return null;
  }

  const config = session.interview_configs;

  // Fetch bill info (only when bill_id is present)
  let bill: Awaited<ReturnType<typeof findBillWithContentById>> | null = null;
  if (config.bill_id) {
    try {
      bill = await findBillWithContentById(config.bill_id);
    } catch (error) {
      console.error("Failed to fetch bill:", error);
      return null;
    }
  }

  const { interview_sessions: _, ...reportData } = report;

  return {
    report: {
      ...reportData,
      bill_id: config.bill_id,
      election_id: config.election_id,
      election_slug: config.election_settings?.slug ?? null,
      election_title: config.election_settings?.title ?? config.name ?? null,
      session_started_at: session.started_at,
      session_completed_at: session.completed_at,
    },
    messages: messages || [],
    bill: bill
      ? {
          id: bill.id,
          name: bill.name,
          thumbnail_url: bill.thumbnail_url,
          bill_content: bill.bill_contents
            ? Array.isArray(bill.bill_contents)
              ? bill.bill_contents[0]
              : bill.bill_contents
            : null,
        }
      : null,
  };
}
