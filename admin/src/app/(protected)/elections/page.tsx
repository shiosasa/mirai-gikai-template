import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/features/auth/server/lib/auth-server";
import { ElectionManager } from "@/features/elections/client/components/election-manager";
import {
  getElectionInterviewStatusMap,
  listElectionCandidates,
  listElectionSettings,
} from "@/features/elections/server/repositories/election-repository";

export default async function ElectionsAdminPage() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/login");
  }

  const [settings, interviewStatusMap] = await Promise.all([
    listElectionSettings(),
    getElectionInterviewStatusMap(),
  ]);
  const initialCandidates =
    settings.length > 0 ? await listElectionCandidates(settings[0].id) : [];

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold">選挙特設ページ管理</h1>
        <p className="text-sm text-muted-foreground mt-1">
          選挙設定（告示日・争点比較項目・公開切替）と候補者情報・開票結果を管理します。
        </p>
      </div>
      <ElectionManager
        initialSettings={settings}
        initialCandidates={initialCandidates}
        initialInterviewStatusMap={interviewStatusMap}
      />
    </div>
  );
}
