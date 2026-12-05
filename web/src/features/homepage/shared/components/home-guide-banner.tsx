import {
  type HomepageContent,
  homepageGuide,
} from "@mirai-gikai/shared/homepage/content";
import {
  ArrowRight,
  BarChart3,
  FileText,
  MessageSquare,
  Newspaper,
  User,
  Users,
} from "lucide-react";
import Link from "next/link";

const icons = {
  bills: FileText,
  questions: MessageSquare,
  topics: Newspaper,
  committees: Users,
  politicians: User,
  budget: BarChart3,
};

export function HomeCouncilHeading({ content }: { content: HomepageContent }) {
  return (
    <div className="flex items-center gap-3">
      <span className="inline-flex items-center rounded-full border border-brand-accent bg-brand-light px-3 py-1 text-[10px] font-bold text-brand">
        {content.councilBadge}
      </span>
      <h2 className="text-2xl font-bold text-mirai-text md:text-3xl">
        {content.councilTitle}
      </h2>
    </div>
  );
}

export function HomeGuideBanner({
  content,
  kind,
  sessionSlug,
}: {
  content: HomepageContent;
  kind: keyof typeof icons;
  sessionSlug?: string;
}) {
  const guide = homepageGuide(content, kind, sessionSlug);
  const targetUrl =
    kind === "questions" && sessionSlug
      ? "/general-questions"
      : kind === "bills" && !content.billsUrl && sessionSlug
        ? "/bills"
        : guide.url;
  const Icon = icons[kind];
  if (!targetUrl) return null;
  const isExternal =
    targetUrl.startsWith("http://") || targetUrl.startsWith("https://");
  return (
    <Link
      href={targetUrl}
      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className="flex items-center justify-between gap-4 bg-card border border-border rounded-lg px-5 py-4 hover:border-primary transition-colors"
    >
      <div className="flex items-start gap-3">
        <Icon className="w-6 h-6 text-primary shrink-0 mt-0.5" />
        <div>
          <p className="font-bold text-mirai-text">{guide.title}</p>
          <p className="mt-0.5 whitespace-pre-wrap text-sm text-mirai-text-secondary">
            {guide.description}
          </p>
        </div>
      </div>
      <ArrowRight className="w-5 h-5 text-mirai-text-muted shrink-0" />
    </Link>
  );
}
