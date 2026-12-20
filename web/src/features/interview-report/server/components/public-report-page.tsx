import "server-only";

import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { resolveInterviewLinks } from "@/features/interview-config/shared/utils/interview-links";
import { NewPostBadge } from "@/features/new-posts/client/components/new-post-provider";
import { ReportContent } from "../../shared/components/report-content";
import { parseOpinions } from "../../shared/utils/format-utils";
import { calculateDuration } from "../../shared/utils/report-utils";
import { getPublicReportById } from "../loaders/get-public-report-by-id";

interface PublicReportPageProps {
  reportId: string;
}

export async function PublicReportPage({ reportId }: PublicReportPageProps) {
  const data = await getPublicReportById(reportId);

  if (!data) {
    notFound();
  }

  const topicTitle =
    data.bill?.bill_content?.title ||
    data.bill?.name ||
    data.election_title ||
    "";
  const { backLink } = resolveInterviewLinks({
    billId: data.bill_id,
    electionSlug: data.election_slug,
  });
  const opinions = parseOpinions(data.opinions);
  const duration = calculateDuration(
    data.session_started_at,
    data.session_completed_at
  );

  return (
    <div className="min-h-dvh bg-mirai-surface">
      {/* 法案サムネイル画像 */}
      {data.bill?.thumbnail_url && (
        <div className="relative w-full h-[320px]">
          <Image
            src={data.bill.thumbnail_url}
            alt={topicTitle}
            fill
            className="object-cover"
          />
        </div>
      )}

      {/* ヘッダーセクション */}
      <div className="px-4 pt-8 pb-4">
        <div className="flex flex-col items-center gap-2">
          <h1 className="text-2xl font-bold text-center text-gray-800">
            <NewPostBadge contentType="interview_report" contentId={reportId} />
            インタビューレポート
          </h1>
          <Link href={backLink} className="text-sm text-black underline">
            {topicTitle}
          </Link>
        </div>
      </div>

      {/* レポート本体（共通コンポーネント） */}
      <div className="px-4 py-8">
        <ReportContent
          reportId={reportId}
          billId={data.bill_id}
          electionSlug={data.election_slug}
          electionTitle={data.election_title}
          summary={data.summary}
          stance={data.stance}
          role={data.role}
          roleTitle={data.role_title}
          municipalityConnection={data.municipality_connection}
          sessionStartedAt={data.session_started_at}
          duration={duration}
          characterCount={data.characterCount}
          roleDescription={data.role_description}
          opinions={opinions}
        />
      </div>
    </div>
  );
}
