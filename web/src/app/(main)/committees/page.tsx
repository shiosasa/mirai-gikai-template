import { isPlenaryOnlyMinutes } from "@mirai-gikai/shared/homepage/content";
import { Container } from "@/components/layouts/container";
import { siteConfig } from "@/config/site.config";
import { CommitteesView } from "@/features/committee-minutes/server/components/committees-view";
import { getAllMeetingsAndCommittees } from "@/features/committee-minutes/server/loaders/get-all-meetings";
import { buildBillPickupItems } from "@/features/committee-minutes/shared/utils/build-bill-pickup-items";
import { getHomepageContent } from "@/features/homepage/server/repositories/homepage-repository";

export async function generateMetadata() {
  const content = await getHomepageContent();
  const title = isPlenaryOnlyMinutes(content)
    ? "定例会・臨時会で話し合われたこと"
    : "本会議・委員会で話し合われたこと";
  return {
    title: `${title} | ${siteConfig.councilName}`,
  };
}

export default async function CommitteesPage() {
  const [
    { plenaryMeetings, committeeMeetings, allCommitteeMeetings },
    content,
  ] = await Promise.all([getAllMeetingsAndCommittees(), getHomepageContent()]);
  const plenaryOnly = isPlenaryOnlyMinutes(content);
  const visibleMeetings = plenaryOnly
    ? plenaryMeetings
    : [...plenaryMeetings, ...committeeMeetings];
  const billPickupCount = buildBillPickupItems(visibleMeetings).length;

  return (
    <Container className="py-8">
      <CommitteesView
        plenaryMeetings={plenaryMeetings}
        allCommitteeMeetings={allCommitteeMeetings}
        billPickupCount={billPickupCount}
        plenaryOnly={plenaryOnly}
      />
    </Container>
  );
}
