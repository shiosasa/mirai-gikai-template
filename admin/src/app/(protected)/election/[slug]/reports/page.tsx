import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getCurrentAdmin } from "@/features/auth/server/lib/auth-server";
import { ElectionReportsManager } from "@/features/elections/client/components/election-reports-manager";
import {
  findElectionSettingBySlug,
  listElectionInterviewReports,
} from "@/features/elections/server/repositories/election-repository";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function ElectionReportsAdminPage({ params }: Props) {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/login");
  }

  const { slug } = await params;
  const setting = await findElectionSettingBySlug(slug);
  if (!setting) {
    notFound();
  }

  const reports = await listElectionInterviewReports(setting.id);

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {setting.title} — みんなの生の声・回答一覧
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            回答の要約・本人公開同意・やり取り全文を確認し、管理者公開承認と特設ページへの掲載を管理します。
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/elections">
            <ArrowLeft className="size-4" />
            <span>選挙特設ページ管理に戻る</span>
          </Link>
        </Button>
      </div>

      <ElectionReportsManager slug={setting.slug} initialReports={reports} />
    </div>
  );
}
