import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CandidateDetailView } from "@/features/elections/server/components/candidate-detail-view";
import { getElectionCandidateDetail } from "@/features/elections/server/loaders/get-elections";

type Props = {
  params: Promise<{ slug: string; id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug, id } = await params;
  const { setting, candidate } = await getElectionCandidateDetail(slug, id);
  if (!setting || !candidate) {
    return { title: "候補者詳細" };
  }
  return {
    title: `${candidate.name} | ${setting.title}`,
  };
}

export default async function ElectionCandidateDetailPage({ params }: Props) {
  const { slug, id } = await params;
  const { setting, candidate } = await getElectionCandidateDetail(slug, id);

  if (!setting || !candidate) {
    notFound();
  }

  return <CandidateDetailView setting={setting} candidate={candidate} />;
}
