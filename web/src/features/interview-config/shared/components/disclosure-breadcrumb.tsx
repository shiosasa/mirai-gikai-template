import { Breadcrumb } from "@/components/ui/breadcrumb";
import { resolveInterviewLinks } from "../utils/interview-links";

interface DisclosureBreadcrumbProps {
  billId?: string | null;
  electionSlug?: string | null;
  electionTitle?: string | null;
  previewToken?: string;
}

export function DisclosureBreadcrumb({
  billId,
  electionSlug,
  electionTitle,
  previewToken,
}: DisclosureBreadcrumbProps) {
  const links = resolveInterviewLinks({ billId, electionSlug, previewToken });
  const items = [
    { label: "TOP", href: "/" },
    {
      label: electionSlug ? (electionTitle ?? "選挙特設ページ") : "法案詳細",
      href: links.backLink,
    },
    {
      label: "AIインタビュー",
      href: links.lpLink,
    },
    { label: "情報開示" },
  ];

  return <Breadcrumb items={items} />;
}
