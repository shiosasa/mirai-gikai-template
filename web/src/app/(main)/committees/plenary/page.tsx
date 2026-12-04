import { isPlenaryOnlyMinutes } from "@mirai-gikai/shared/homepage/content";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import { getAllMeetingsAndCommittees } from "@/features/committee-minutes/server/loaders/get-all-meetings";
import type { MeetingArchive } from "@/features/committee-minutes/server/repositories/meeting-repository";
import { PlenaryMeetingSection } from "@/features/committee-minutes/shared/components/plenary-meeting-section";
import { getHomepageContent } from "@/features/homepage/server/repositories/homepage-repository";

type PlenarySearchParams = { type?: string; meetingId?: string };

function parseMeetingId(value?: string): number | null {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

function filterPlenaryMeetings(
  plenaryMeetings: MeetingArchive[],
  params: PlenarySearchParams
): { meetings: MeetingArchive[]; selectedMeeting: MeetingArchive | null } {
  const meetingId = parseMeetingId(params.meetingId);
  if (meetingId !== null) {
    const matched = plenaryMeetings.find((m) => m.id === meetingId) ?? null;
    return {
      meetings: matched ? [matched] : [],
      selectedMeeting: matched,
    };
  }
  const selectedType =
    params.type === "定例会" || params.type === "臨時会" ? params.type : null;
  if (!selectedType) {
    return { meetings: plenaryMeetings, selectedMeeting: null };
  }
  return {
    meetings: plenaryMeetings.filter((meeting) => {
      if (meeting.meetingType === selectedType) return true;
      if (meeting.meetingType !== "本会議") return false;
      return selectedType === "臨時会"
        ? meeting.title.includes("臨時")
        : !meeting.title.includes("臨時");
    }),
    selectedMeeting: null,
  };
}

function resolvePlenaryTitle(
  plenaryOnly: boolean,
  params: PlenarySearchParams,
  selectedMeeting: MeetingArchive | null
): string {
  if (selectedMeeting) return selectedMeeting.title;
  if (params.type === "定例会" || params.type === "臨時会") return params.type;
  return plenaryOnly ? "定例会・臨時会" : "本会議";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<PlenarySearchParams>;
}) {
  const [{ plenaryMeetings }, content, params] = await Promise.all([
    getAllMeetingsAndCommittees(),
    getHomepageContent(),
    searchParams ?? Promise.resolve({} as PlenarySearchParams),
  ]);
  const { selectedMeeting } = filterPlenaryMeetings(plenaryMeetings, params);
  return {
    title: resolvePlenaryTitle(
      isPlenaryOnlyMinutes(content),
      params,
      selectedMeeting
    ),
  };
}

export default async function PlenaryPage({
  searchParams,
}: {
  searchParams?: Promise<PlenarySearchParams>;
}) {
  const [{ plenaryMeetings }, content, params] = await Promise.all([
    getAllMeetingsAndCommittees(),
    getHomepageContent(),
    searchParams ?? Promise.resolve({} as PlenarySearchParams),
  ]);
  const plenaryOnly = isPlenaryOnlyMinutes(content);
  const { meetings: filteredMeetings, selectedMeeting } = filterPlenaryMeetings(
    plenaryMeetings,
    params
  );
  const heading = resolvePlenaryTitle(plenaryOnly, params, selectedMeeting);

  if (filteredMeetings.length === 0) {
    return (
      <Container className="py-8">
        <div className="text-center">
          <p className="text-sm text-mirai-text-muted">
            {heading}の記録は準備中です。
          </p>
        </div>
      </Container>
    );
  }

  return (
    <Container className="py-8">
      <div className="mb-8">
        <Link
          href="/committees"
          className="text-sm text-primary-accent hover:text-primary font-medium mb-4 inline-block"
        >
          ← 戻る
        </Link>
        <h1 className="text-2xl font-bold text-mirai-text">{heading}</h1>
      </div>

      <div className="space-y-8">
        {filteredMeetings.map((meeting) => (
          <PlenaryMeetingSection key={meeting.id} meeting={meeting} />
        ))}
      </div>
    </Container>
  );
}
