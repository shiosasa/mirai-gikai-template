import { Breadcrumb, type BreadcrumbItem } from "@/components/ui/breadcrumb";
import {
  getInterviewReportCompleteLink,
  resolveInterviewLinks,
} from "@/features/interview-config/shared/utils/interview-links";

interface ReportBreadcrumbProps {
  billId?: string | null;
  electionSlug?: string | null;
  electionTitle?: string | null;
  reportId?: string;
  additionalItems?: BreadcrumbItem[];
}

export function ReportBreadcrumb({
  billId,
  electionSlug,
  electionTitle,
  reportId,
  additionalItems = [],
}: ReportBreadcrumbProps) {
  const { backLink, lpLink } = resolveInterviewLinks({
    billId,
    electionSlug,
  });
  const baseItems: BreadcrumbItem[] = [
    { label: "TOP", href: "/" },
    {
      label: electionSlug ? (electionTitle ?? "選挙特設ページ") : "議案詳細",
      href: backLink,
    },
    { label: "AIインタビュー", href: lpLink },
    {
      label: "レポート",
      href: reportId ? getInterviewReportCompleteLink(reportId) : undefined,
    },
  ];

  return <Breadcrumb items={[...baseItems, ...additionalItems]} />;
}
