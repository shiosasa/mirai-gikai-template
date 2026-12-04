import { isPlenaryMeetingType } from "./meeting-type";

export function buildSessionPath(ref: {
  meeting_type: string;
  meeting_id: number;
  session_id: number;
}): string {
  const base = isPlenaryMeetingType(ref.meeting_type)
    ? "/committees/plenary"
    : "/committees/committee";
  return `${base}/${ref.meeting_id}/${ref.session_id}`;
}
