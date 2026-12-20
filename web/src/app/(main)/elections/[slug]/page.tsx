import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ElectionSpecialView } from "@/features/elections/client/components/election-special-view";
import { getElectionDetailBySlug } from "@/features/elections/server/loaders/get-elections";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { setting } = await getElectionDetailBySlug(slug);
  if (!setting) {
    return { title: "選挙特設ページ" };
  }
  if (!setting.is_published) {
    return {
      title: `${setting.title}（準備中）`,
      robots: { index: false, follow: false },
    };
  }
  return {
    title: setting.title,
  };
}

export default async function ElectionSpecialPage({ params }: Props) {
  const { slug } = await params;
  const { setting, candidates, hasPublicInterview, voices } =
    await getElectionDetailBySlug(slug);

  if (!setting) {
    notFound();
  }

  return (
    <ElectionSpecialView
      setting={setting}
      candidates={candidates}
      hasPublicInterview={hasPublicInterview}
      voices={voices}
    />
  );
}
