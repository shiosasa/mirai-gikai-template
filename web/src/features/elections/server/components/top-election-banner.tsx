import { ArrowRight, Vote } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getTopElectionBanner } from "../loaders/get-elections";

export async function TopElectionBanner() {
  const election = await getTopElectionBanner().catch(() => null);
  if (!election) return null;

  return (
    <div className="rounded-2xl border border-primary-accent bg-primary/10 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold text-primary-accent">
          <Vote aria-hidden="true" className="size-4" />
          選挙特設ページ公開中
        </div>
        <h2 className="text-lg sm:text-xl font-bold text-mirai-text">
          {election.title}
        </h2>
      </div>
      <Button asChild size="sm">
        <Link href={`/elections/${election.slug}`}>
          特設ページを見る
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </Button>
    </div>
  );
}
