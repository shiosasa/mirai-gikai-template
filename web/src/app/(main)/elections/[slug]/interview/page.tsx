import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getElectionDetailBySlug } from "@/features/elections/server/loaders/get-elections";
import { InterviewLPPage } from "@/features/interview-config/client/components/interview-lp-page";
import { getInterviewConfigByElectionId } from "@/features/interview-config/server/loaders/get-interview-config";
import { getLatestInterviewSession } from "@/features/interview-session/server/loaders/get-latest-interview-session";
import { getSiteAppearance } from "@/features/site-appearance/server/loaders/get-site-appearance";
import { env } from "@/lib/env";

interface ElectionInterviewPageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: ElectionInterviewPageProps): Promise<Metadata> {
  const { slug } = await params;
  const { setting } = await getElectionDetailBySlug(slug);

  if (!setting || !setting.is_published) {
    return {
      title: "選挙特設ページ",
    };
  }

  const description = `${setting.title}についての匿名AIインタビュー`;
  const { ogpImageUrl } = await getSiteAppearance();
  const defaultOgpUrl = new URL(ogpImageUrl, env.webUrl).toString();

  return {
    title: `AIインタビュー - ${setting.title}`,
    description,
    alternates: {
      canonical: `/elections/${setting.slug}/interview`,
    },
    openGraph: {
      title: `AIインタビュー - ${setting.title}`,
      description,
      type: "website",
      images: [
        {
          url: defaultOgpUrl,
          alt: `${setting.title} のAIインタビューページ`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `AIインタビュー - ${setting.title}`,
      description,
      images: [defaultOgpUrl],
    },
  };
}

export default async function ElectionInterviewPage({
  params,
}: ElectionInterviewPageProps) {
  const { slug } = await params;
  const { setting } = await getElectionDetailBySlug(slug);

  if (!setting || !setting.is_published) {
    notFound();
  }

  const interviewConfig = await getInterviewConfigByElectionId(setting.id);
  if (!interviewConfig) {
    notFound();
  }

  const latestSession = await getLatestInterviewSession(interviewConfig.id);

  return (
    <InterviewLPPage
      election={{ slug: setting.slug, title: setting.title }}
      interviewConfig={interviewConfig}
      sessionInfo={latestSession}
    />
  );
}
