import { Undo2 } from "lucide-react";
import Link from "next/link";
import { resolveInterviewLinks } from "@/features/interview-config/shared/utils/interview-links";

interface BackToBillButtonProps {
  billId?: string | null;
  electionSlug?: string | null;
}

export function BackToBillButton({
  billId,
  electionSlug,
}: BackToBillButtonProps) {
  const { backLink } = resolveInterviewLinks({ billId, electionSlug });
  return (
    <Link
      href={backLink}
      className="flex items-center justify-center gap-2.5 px-6 py-3 border border-gray-800 rounded-full bg-white"
    >
      <Undo2 className="w-5 h-5 text-gray-800" />
      <span className="text-base font-bold text-gray-800">
        {electionSlug ? "選挙特設ページに戻る" : "議案の記事に戻る"}
      </span>
    </Link>
  );
}
