import { isPlenaryOnlyMinutes } from "@mirai-gikai/shared/homepage/content";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import { getAllMeetingsAndCommittees } from "@/features/committee-minutes/server/loaders/get-all-meetings";
import { PlenaryMeetingSection } from "@/features/committee-minutes/shared/components/plenary-meeting-section";
import { getHomepageContent } from "@/features/homepage/server/repositories/homepage-repository";

type PlenarySearchParams = { type?: string };

function resolvePlenaryTitle(plenaryOnly: boolean, type?: string): string {
  if (type === "定例会" || type === "臨時会") return type;
  return plenaryOnly ? "定例会・臨時会" : "本会議";
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Promise<PlenarySearchParams>;
}) {
  const [content, params] = await Promise.all([
    getHomepageContent(),
    searchParams ?? Promise.resolve({} as PlenarySearchParams),
  ]);
  return {
    title: resolvePlenaryTitle(isPlenaryOnlyMinutes(content), params.type),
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
  const selectedType =
    params.type === "定例会" || params.type === "臨時会" ? params.type : null;
  const filteredMeetings = selectedType
    ? plenaryMeetings.filter((meeting) => {
        if (meeting.meetingType === selectedType) return true;
        if (meeting.meetingType !== "本会議") return false;
        return selectedType === "臨時会"
          ? meeting.title.includes("臨時")
          : !meeting.title.includes("臨時");
      })
    : plenaryMeetings;
  const heading = resolvePlenaryTitle(plenaryOnly, selectedType ?? undefined);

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
