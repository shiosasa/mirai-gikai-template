import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getElectionDetailBySlug } from "@/features/elections/server/loaders/get-elections";
import { InterviewDisclosurePage } from "@/features/interview-config/server/components/interview-disclosure-page";
import { getInterviewConfigByElectionId } from "@/features/interview-config/server/loaders/get-interview-config";
import { loadDisclosureData } from "@/features/interview-config/server/loaders/load-disclosure-data";

interface ElectionDisclosurePageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: ElectionDisclosurePageProps): Promise<Metadata> {
  const { slug } = await params;
  const { setting } = await getElectionDetailBySlug(slug);

  if (!setting || !setting.is_published) {
    return {
      title: "選挙特設ページ",
    };
  }

  return {
    title: `AIインタビューに関する情報開示 - ${setting.title}`,
    description: `${setting.title}のAIインタビューにおける透明性および技術仕様に関する開示事項`,
  };
}

export default async function ElectionDisclosurePage({
  params,
}: ElectionDisclosurePageProps) {
  const { slug } = await params;
  const { setting } = await getElectionDetailBySlug(slug);

  if (!setting || !setting.is_published) {
    notFound();
  }

  const interviewConfig = await getInterviewConfigByElectionId(setting.id);
  if (!interviewConfig) {
    notFound();
  }

  const disclosureData = await loadDisclosureData(null, interviewConfig, {
    slug: setting.slug,
    title: setting.title,
  });

  return <InterviewDisclosurePage {...disclosureData} />;
}
