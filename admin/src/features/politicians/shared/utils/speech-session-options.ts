import {
  ALL_MEETING_TYPES,
  type MeetingType,
} from "@mirai-gikai/shared/meetings/meeting-type";
import { buildSessionPath } from "@mirai-gikai/shared/meetings/session-path";
import type { SpeechSession, SpeechSessionRow } from "../types/speech";

export function buildSpeechSessionOptions(rows: SpeechSessionRow[]) {
  const sessions: SpeechSession[] = [];
  const invalidIds: number[] = [];
  for (const row of rows) {
    const meeting = row.meetings;
    const meetingType = ALL_MEETING_TYPES.find(
      (type) => type === meeting?.meeting_type
    );
    if (
      row.meeting_id === null ||
      !row.date ||
      !meeting?.title ||
      meeting.id !== row.meeting_id ||
      !meetingType
    ) {
      invalidIds.push(row.id);
      continue;
    }
    sessions.push({
      id: row.id,
      meetingId: row.meeting_id,
      meetingType: meetingType as MeetingType,
      meetingTitle: meeting.title,
      sessionTitle: row.session_title,
      date: row.date,
    });
  }
  return { sessions, invalidIds };
}

export function formatSpeechSession(session: SpeechSession): string {
  const title = session.sessionTitle ? `・${session.sessionTitle}` : "";
  return `${session.meetingTitle}（${session.date.replace(/-/g, "/")}）${title}`;
}

export function buildSpeechSessionUrl(
  webUrl: string,
  session: SpeechSession
): string {
  return `${webUrl.replace(/\/+$/, "")}${buildSessionPath({
    meeting_type: session.meetingType,
    meeting_id: session.meetingId,
    session_id: session.id,
  })}`;
}
