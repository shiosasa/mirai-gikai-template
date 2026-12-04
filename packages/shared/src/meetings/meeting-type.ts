export const STANDARD_MEETING_TYPES = ["本会議", "委員会"] as const;
export const PLENARY_ONLY_MEETING_TYPES = ["定例会", "臨時会"] as const;
export const PLENARY_MEETING_TYPES = ["本会議", "定例会", "臨時会"] as const;
export const ALL_MEETING_TYPES = [
  "本会議",
  "委員会",
  "定例会",
  "臨時会",
] as const;

export type MeetingType = (typeof ALL_MEETING_TYPES)[number];

/** 有効な会議区分かどうか */
export function isMeetingType(value: string): value is MeetingType {
  return ALL_MEETING_TYPES.includes(value as MeetingType);
}

/** 本会議系（「本会議」「定例会」「臨時会」）の会議区分かどうか */
export function isPlenaryMeetingType(meetingType: string): boolean {
  return PLENARY_MEETING_TYPES.includes(
    meetingType as (typeof PLENARY_MEETING_TYPES)[number]
  );
}

/** 委員会系の会議区分かどうか */
export function isCommitteeMeetingType(meetingType: string): boolean {
  return meetingType === "委員会";
}
