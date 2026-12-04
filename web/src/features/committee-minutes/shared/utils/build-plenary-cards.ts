import type { MeetingType } from "@mirai-gikai/shared/meetings/meeting-type";

export interface PlenaryCardSource {
  id: number;
  title: string;
  meetingType: MeetingType;
  sessions: { id: number }[];
  sessionCount: number;
}

export interface PlenaryCard {
  id: number;
  title: string;
  href: string;
  badgeLabel: "定例会" | "臨時会";
  isExtraordinary: boolean;
  sessionCount: number;
  sessionIds: number[];
}

/**
 * 「本会議のみ（定例会・臨時会）」モード時に、登録された各会議を
 * /committees 一覧用のカード配列に変換する。
 */
export function buildPlenaryCards(
  meetings: PlenaryCardSource[]
): PlenaryCard[] {
  return meetings.map((meeting) => {
    const isExtraordinary =
      meeting.meetingType === "臨時会" ||
      (meeting.meetingType === "本会議" && meeting.title.includes("臨時"));
    const badgeLabel = isExtraordinary ? "臨時会" : "定例会";
    return {
      id: meeting.id,
      title: meeting.title,
      href: `/committees/plenary?meetingId=${meeting.id}`,
      badgeLabel,
      isExtraordinary,
      sessionCount: meeting.sessionCount,
      sessionIds: meeting.sessions.map((session) => session.id),
    };
  });
}
