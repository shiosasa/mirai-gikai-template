"use client";

import {
  type HomepageContent,
  homepageDefaults,
} from "@mirai-gikai/shared/homepage/content";
import { ExternalLink, Github } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site.config";
import { useSiteAppearance } from "@/features/site-appearance/client/components/site-appearance-provider";
import { SiteTitle } from "@/features/site-appearance/client/components/site-symbol";
import { LinkButton } from "./link-button";

export function About({
  content = homepageDefaults,
}: {
  content?: HomepageContent;
}) {
  const { operatorName, operatorContactUrl, brandName, sourceCodeUrl } =
    useSiteAppearance();
  return (
    <div className="py-10">
      <div className="flex flex-col gap-4">
        {/* ヘッダー */}
        <div className="flex flex-col gap-4">
          <h2 className="text-balance text-2xl font-bold text-home-about-title sm:text-3xl">
            {content.aboutTitle}
          </h2>
          <p className="text-sm font-bold text-primary-accent">
            {content.aboutBadge}
          </p>
        </div>

        {/* コンテンツ */}
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h3 className="whitespace-pre-line text-2xl font-bold leading-[43.2px]">
              {content.aboutHeadline}
            </h3>
            <p className="whitespace-pre-wrap text-[15px] leading-[28px] text-black">
              {content.aboutDescription}
            </p>
          </div>

          <details className="group rounded-xl border border-home-hero-border bg-home-hero-base p-4 text-sm text-mirai-text-secondary">
            <summary className="cursor-pointer list-none text-sm font-bold leading-snug text-home-about-title">
              {brandName}の目的とポリシー
              <span className="mt-0.5 block text-xs sm:text-sm">
                （
                {siteConfig.interviewTone.dialectName
                  ? "押したら見れるで！"
                  : "クリックで開きます"}
                ）
              </span>
            </summary>
            <div className="mt-4 space-y-4 border-t border-gray-200 pt-4 text-[13px] leading-relaxed">
              <p>
                このサイトは、{siteConfig.councilName}
                の審議内容をAIを通じて分かりやすくすることで、
                {siteConfig.residentLabel}
                の皆さんにより身近に感じてもらうことを目的としています。
              </p>
              <ul className="list-disc space-y-2 pl-5">
                <li>
                  <strong>免責事項：</strong>
                  本サイトは政党チームみらいや{siteConfig.councilName}
                  が運営しているものではありません。
                </li>
                <li>
                  <strong>運営について：</strong>
                  本サイトは「チームみらい」の活動理念に共感し、「チームみらい」開発の「みらい議会」をベースに作成・運営している非公式プラットフォームです。
                </li>
                <li>
                  <strong>情報の更新について：</strong>
                  {siteConfig.councilName}
                  の公式議事録は次回議会の前日に公表されるため、掲載内容の反映には時間差があります。
                </li>
                <li>
                  <strong>対話の活用：</strong>
                  インタビュー内容は、{siteConfig.municipalityKind}
                  政への提言や公開データとして活用する場合があります。
                </li>
                <li>
                  <strong>情報の正確性：</strong>
                  AIを使って情報を整理しています。正確な情報は
                  {siteConfig.councilName}の公式資料をご確認ください。
                </li>
                {sourceCodeUrl && (
                  <li>
                    <strong>GitHub：</strong>
                    本サイトのソースコードはGitHub（
                    {sourceCodeUrl.replace(/^https?:\/\//, "")}
                    ）にて公開しています。
                  </li>
                )}
              </ul>
            </div>
          </details>

          <div className="space-y-2">
            {siteConfig.externalLinks.localPortal && (
              <>
                <p className="text-sm leading-relaxed text-mirai-text-secondary">
                  ほかの地域の地方版も、全国のリンク集から見られます。
                </p>
                <Button
                  asChild
                  variant="outline"
                  className="h-auto w-fit rounded-full px-5 py-2.5"
                >
                  <a
                    href={siteConfig.externalLinks.localPortal}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    全国「地方版みらい議会」リンク集
                    <ExternalLink aria-hidden="true" className="size-4" />
                  </a>
                </Button>
              </>
            )}
            <div className="flex flex-wrap gap-2">
              {sourceCodeUrl && (
                <Button
                  asChild
                  variant="outline"
                  className="h-auto w-fit rounded-full px-5 py-2.5"
                >
                  <a
                    href={sourceCodeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2"
                  >
                    <Github aria-hidden="true" className="size-4" />
                    GitHub
                    <ExternalLink
                      aria-hidden="true"
                      className="size-3.5 text-gray-400"
                    />
                  </a>
                </Button>
              )}
              <Button
                asChild
                variant="outline"
                className="h-auto w-fit rounded-full px-5 py-2.5"
              >
                <a
                  href="https://shiosasa.github.io/mirai-gikai-template/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  みらい議会 自治体テンプレート
                  <ExternalLink
                    aria-hidden="true"
                    className="ml-1 size-4 text-mirai-text-secondary"
                  />
                </a>
              </Button>
            </div>
          </div>

          {/* もっと詳しく知るボタン */}
          {siteConfig.externalLinks.aboutNote && (
            <LinkButton
              href={siteConfig.externalLinks.aboutNote}
              icon={{
                src: "/icons/note-icon.png",
                alt: "note",
                width: 25,
                height: 25,
              }}
            >
              <SiteTitle />
              とは
            </LinkButton>
          )}

          {/* 非公式運営時: 帰属・免責表記 */}
          {!siteConfig.features.showTeamMiraiSection && (
            <div className="flex flex-col gap-4 pt-2 border-t border-gray-200">
              <div className="flex flex-col gap-2 text-[13px] leading-relaxed text-mirai-text-secondary">
                <p>
                  このサイトは「チームみらい」開発の「みらい議会」をベースに作成しています。
                </p>

                <div className="flex flex-col gap-4">
                  <LinkButton
                    href="https://team-mir.ai/"
                    icon={{
                      src: "/icons/team-mirai-logo.png",
                      alt: "Team Mirai",
                      width: 48,
                      height: 41,
                    }}
                  >
                    「チームみらい」について
                  </LinkButton>

                  <LinkButton
                    href="https://gikai.team-mir.ai/"
                    icon={{
                      src: "/icons/interview-icon-3.svg",
                      alt: "",
                      width: 18,
                      height: 17,
                    }}
                  >
                    本家「みらい議会」（国会版）を見に行く
                  </LinkButton>
                </div>
              </div>

              <div className="flex flex-col gap-1 text-[13px] leading-relaxed text-mirai-text-secondary">
                <p>
                  このサイトは「チームみらい」の公式ではない、非公式のサイトです。
                  <br />
                  ご意見や不具合等がございましたら党公式への連絡ではなく、
                  <br />
                  開発者の　
                  {operatorContactUrl ? (
                    <Link
                      href={operatorContactUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2 hover:opacity-70 transition-opacity"
                    >
                      {operatorName}
                    </Link>
                  ) : (
                    operatorName
                  )}
                  　にご連絡お願いします。
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
