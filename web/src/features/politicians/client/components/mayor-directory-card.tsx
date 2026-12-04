import { ArrowRight, BookOpen, Globe, Share2 } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/config/site.config";
import { getHttpUrl } from "@/lib/utils/external-url";
import type { MayorProfile } from "../../shared/types/mayor";
import { calculateAge } from "../../shared/utils/calculate-age";
import { collectPoliticianLinks } from "../../shared/utils/politician-links";
import { MayorPolicyPillars } from "./mayor-policy-pillars";

type Props = {
  mayor: MayorProfile | null;
};

export function MayorDirectoryCard({ mayor }: Props) {
  const mayorName = mayor?.name?.trim();
  const faction = mayor?.faction?.trim();
  const age = calculateAge(mayor?.birth_date ?? null, new Date());
  const links = collectPoliticianLinks({
    homepage: mayor?.homepage,
    blog_url: mayor?.blog_url,
    sns_links: mayor?.sns_links,
  });
  const hasHomepage = links.some((link) => link.platform === "homepage");
  const hasBlog = links.some(
    (link) => link.platform === "blog" || link.platform === "note"
  );
  const hasSns = links.some(
    (link) =>
      link.platform !== "homepage" &&
      link.platform !== "blog" &&
      link.platform !== "note"
  );

  return (
    <Card className="rounded-md border-mirai-border bg-card shadow-none">
      <Link
        href="/politicians/mayor"
        aria-label={
          mayorName
            ? `${mayorName}のプロフィールを見る`
            : `${siteConfig.mayorLabel}プロフィールを見る`
        }
        className="block p-5 outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary sm:p-6"
      >
        <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
          <Avatar className="size-36 shrink-0 sm:size-48">
            <AvatarImage
              src={getHttpUrl(mayor?.image_url) ?? undefined}
              alt=""
            />
            <AvatarFallback className="bg-brand-light text-2xl text-mirai-text">
              {mayorName?.slice(0, 1) ?? siteConfig.municipalityKind}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            {mayor?.name_kana && (
              <p className="text-xs text-mirai-text-secondary">
                {mayor.name_kana}
              </p>
            )}
            <h3 className="mt-1 break-words text-xl font-bold text-mirai-text">
              {mayorName || `${siteConfig.mayorLabel}プロフィール`}
            </h3>
            {age !== null && (
              <p className="mt-2 text-sm text-mirai-text-secondary">
                年齢：{age}歳
              </p>
            )}
            {faction && (
              <p className="mt-1 text-sm text-mirai-text-secondary">
                所属会派：{faction}
              </p>
            )}
            {links.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                {hasHomepage && (
                  <span
                    title="公式HP"
                    className="inline-flex items-center gap-1 rounded-full bg-brand-light px-2 py-0.5 text-xs font-medium text-brand"
                  >
                    <Globe aria-hidden="true" className="size-3" />
                    HP
                  </span>
                )}
                {hasBlog && (
                  <span
                    title="ブログ・note"
                    className="inline-flex items-center gap-1 rounded-full bg-brand-light px-2 py-0.5 text-xs font-medium text-brand"
                  >
                    <BookOpen aria-hidden="true" className="size-3" />
                    ブログ
                  </span>
                )}
                {hasSns && (
                  <span
                    title="SNS"
                    className="inline-flex items-center gap-1 rounded-full bg-brand-light px-2 py-0.5 text-xs font-medium text-brand"
                  >
                    <Share2 aria-hidden="true" className="size-3" />
                    SNS
                  </span>
                )}
              </div>
            )}
            <p className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary-accent">
              プロフィールを見る
              <ArrowRight aria-hidden="true" className="size-4" />
            </p>
          </div>
        </div>
        <MayorPolicyPillars bio={mayor?.bio ?? null} />
      </Link>
    </Card>
  );
}
