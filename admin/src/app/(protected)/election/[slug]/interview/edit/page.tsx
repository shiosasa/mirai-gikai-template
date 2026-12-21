import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site.config";
import { getCurrentAdmin } from "@/features/auth/server/lib/auth-server";
import {
  ensureElectionInterviewConfig,
  findElectionSettingBySlug,
} from "@/features/elections/server/repositories/election-repository";
import { InterviewConfigForm } from "@/features/interview-config/client/components/interview-config-form";
import { InterviewQuestionList } from "@/features/interview-config/client/components/interview-question-list";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function ElectionInterviewEditPage({ params }: Props) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/login");
  }

  const { slug } = await params;
  const setting = await findElectionSettingBySlug(slug);
  if (!setting) {
    notFound();
  }

  const { config, questions } = await ensureElectionInterviewConfig({
    electionId: setting.id,
    electionTitle: setting.title,
    cityName: siteConfig.cityName,
  });

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {setting.title} — 匿名AIインタビュー設定・質問編集
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            インタビューの設定（公開状態・モード・テーマ・知識ソース・予定時間・使用モデル）と質問・クイックリプライを編集します。
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/elections">
            <ArrowLeft className="size-4" />
            <span>選挙特設ページ管理に戻る</span>
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <InterviewConfigForm config={config} />
        <div className="space-y-4">
          <h2 className="text-lg font-bold">質問リスト</h2>
          <InterviewQuestionList
            interviewConfigId={config.id}
            questions={questions}
          />
        </div>
      </div>
    </div>
  );
}
