"use client";

import {
  ELECTION_SOCIAL_LABELS,
  type ElectionSocialType,
} from "@mirai-gikai/shared/elections/election-constants";
import {
  type ElectionCandidateRecord,
  type ElectionSettingRecord,
  extractDistinctDistricts,
  filterCandidatesByDistrict,
  formatDateWithWeekdayJa,
  formatVoteCountJa,
  getCandidateTermByNoticeDate,
  getElectionResultBadgeLabel,
  getPressSourceDisplayLabel,
  hasAnyElectionResult,
  resolveEffectiveIssueFields,
} from "@mirai-gikai/shared/elections/election-utils";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileText,
  MessageSquareQuote,
  Scale,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Container } from "@/components/layouts/container";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site.config";
import type { TopicVoice } from "@/features/bills/shared/types";

const INITIAL_VOICE_LIMIT = 3;

type Props = {
  setting: ElectionSettingRecord;
  candidates: ElectionCandidateRecord[];
  hasPublicInterview?: boolean;
  voices?: TopicVoice[];
};

function getSocialLabel(type: ElectionSocialType, label?: string): string {
  return label?.trim() || ELECTION_SOCIAL_LABELS[type];
}

export function ElectionSpecialView({
  setting,
  candidates,
  hasPublicInterview = false,
  voices = [],
}: Props) {
  const [selectedDistrict, setSelectedDistrict] = useState<string>("all");
  const [openIssues, setOpenIssues] = useState<Record<string, boolean>>({});
  const [showAllVoices, setShowAllVoices] = useState(false);

  if (!setting.is_published) {
    return (
      <Container className="py-12">
        <div className="mx-auto max-w-2xl rounded-2xl border border-mirai-border bg-white p-8 text-center space-y-4">
          <span className="inline-flex items-center rounded-full bg-mirai-surface-grouped px-3 py-1 text-xs font-semibold text-mirai-text-secondary">
            準備中
          </span>
          <h1 className="text-2xl font-bold text-mirai-text">
            {setting.title}
          </h1>
          <p className="text-sm leading-relaxed text-mirai-text-secondary">
            この選挙特設ページは現在公開準備中です。公開までしばらくお待ちください。
          </p>
          <div className="pt-2">
            <Button asChild variant="outline">
              <Link href="/">トップページへ戻る</Link>
            </Button>
          </div>
        </div>
      </Container>
    );
  }

  const candidateTerm = getCandidateTermByNoticeDate(setting.notice_date);
  const districts = extractDistinctDistricts(candidates);
  const filteredCandidates = filterCandidatesByDistrict(
    candidates,
    selectedDistrict
  );
  const effectiveIssues = resolveEffectiveIssueFields(setting.issue_fields);
  const showResultHeaderBadge = hasAnyElectionResult(candidates);

  return (
    <Container className="py-8 space-y-8">
      {/* ヘッダー */}
      <header className="rounded-2xl border border-mirai-border bg-white p-6 sm:p-8 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary-accent">
            選挙特設ページ
          </span>
          {showResultHeaderBadge && (
            <span className="inline-flex items-center rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">
              開票結果・当選情報掲載中
            </span>
          )}
          <span className="text-xs text-mirai-text-muted ml-auto">
            最終更新日：
            {formatDateWithWeekdayJa(setting.updated_at.slice(0, 10))}
          </span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-bold text-mirai-text">
          {setting.title}
        </h1>

        <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 text-sm">
          {setting.notice_date && (
            <div className="rounded-xl border border-mirai-border bg-mirai-surface p-3">
              <dt className="text-xs font-semibold text-mirai-text-muted flex items-center gap-1">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                告示日
              </dt>
              <dd className="mt-1 font-bold text-mirai-text">
                {formatDateWithWeekdayJa(setting.notice_date)}
              </dd>
            </div>
          )}
          {(setting.early_voting_start || setting.early_voting_end) && (
            <div className="rounded-xl border border-mirai-border bg-mirai-surface p-3">
              <dt className="text-xs font-semibold text-mirai-text-muted flex items-center gap-1">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                期日前投票期間
              </dt>
              <dd className="mt-1 font-bold text-mirai-text">
                {formatDateWithWeekdayJa(setting.early_voting_start)}
                {setting.early_voting_end
                  ? ` ～ ${formatDateWithWeekdayJa(setting.early_voting_end)}`
                  : ""}
              </dd>
            </div>
          )}
          {setting.voting_date && (
            <div className="rounded-xl border border-mirai-border bg-mirai-surface p-3">
              <dt className="text-xs font-semibold text-mirai-text-muted flex items-center gap-1">
                <CalendarDays aria-hidden="true" className="size-3.5" />
                投開票日
              </dt>
              <dd className="mt-1 font-bold text-mirai-text">
                {formatDateWithWeekdayJa(setting.voting_date)}
              </dd>
            </div>
          )}
        </dl>

        {/* 掲載基準・中立性ルール（折りたたみ） */}
        {setting.policy_note.trim() && (
          <details className="rounded-xl border border-mirai-border bg-mirai-surface-grouped p-4 text-sm">
            <summary className="cursor-pointer font-bold text-mirai-text flex items-center gap-2">
              <Scale
                aria-hidden="true"
                className="size-4 text-primary-accent"
              />
              掲載基準・中立性ルールを確認する
            </summary>
            <p className="mt-3 whitespace-pre-wrap text-xs sm:text-sm leading-relaxed text-mirai-text-secondary">
              {setting.policy_note}
            </p>
          </details>
        )}
      </header>

      {/* 選挙区絞り込み */}
      {districts.length > 0 && (
        <section className="space-y-2">
          <div className="text-xs font-bold text-mirai-text-muted">
            選挙区で絞り込み
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant={selectedDistrict === "all" ? "default" : "outline"}
              onClick={() => setSelectedDistrict("all")}
            >
              すべて（{candidates.length}名）
            </Button>
            {districts.map((d) => (
              <Button
                key={d}
                type="button"
                size="sm"
                variant={selectedDistrict === d ? "default" : "outline"}
                onClick={() => setSelectedDistrict(d)}
              >
                {d}
              </Button>
            ))}
          </div>
        </section>
      )}

      {/* 候補者一覧 */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-mirai-text flex items-center gap-2">
            <Users aria-hidden="true" className="size-5 text-primary-accent" />
            {candidateTerm}一覧（{filteredCandidates.length}名 / 五十音順）
          </h2>
        </div>

        {filteredCandidates.length === 0 ? (
          <div className="rounded-2xl border border-mirai-border bg-white p-8 text-center text-sm text-mirai-text-muted">
            現在公開されている{candidateTerm}情報はありません。
          </div>
        ) : (
          <div className="space-y-4">
            {filteredCandidates.map((candidate) => {
              const resultBadge = getElectionResultBadgeLabel(
                candidate.election_result
              );
              const formattedVotes = formatVoteCountJa(candidate.vote_count);
              const detailHref = `/elections/${setting.slug}/candidates/${candidate.id}`;

              return (
                <article
                  key={candidate.id}
                  className="rounded-2xl border border-mirai-border bg-white p-5 sm:p-6 shadow-xs"
                >
                  <div className="flex flex-col sm:flex-row gap-5">
                    {/* 似顔絵（同一規格・正方形） */}
                    <div className="w-28 h-28 sm:w-32 sm:h-32 shrink-0 overflow-hidden rounded-xl border border-mirai-border bg-mirai-surface-grouped flex items-center justify-center">
                      {candidate.avatar_url ? (
                        <img
                          src={candidate.avatar_url}
                          alt={`${candidate.name}の似顔絵`}
                          className="h-full w-full aspect-square object-cover"
                        />
                      ) : (
                        <span className="px-2 text-center text-xs font-medium text-mirai-text-muted">
                          似顔絵作成中
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0 space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-lg sm:text-xl font-bold text-mirai-text">
                          {candidate.name}
                        </h3>
                        {candidate.kana && (
                          <span className="text-xs text-mirai-text-muted">
                            （{candidate.kana}）
                          </span>
                        )}
                        <span className="rounded-full bg-mirai-surface-grouped px-2.5 py-0.5 text-xs font-semibold text-mirai-text-secondary">
                          {candidate.status}
                        </span>
                        {candidate.age !== null && (
                          <span className="text-xs text-mirai-text-muted">
                            {candidate.age}歳
                          </span>
                        )}
                        {candidate.district && (
                          <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary-accent">
                            {candidate.district}
                          </span>
                        )}
                        {resultBadge && (
                          <span className="rounded-full bg-brand px-3 py-0.5 text-xs font-bold text-white">
                            {resultBadge}
                          </span>
                        )}
                        {formattedVotes && (
                          <span className="rounded-full border border-mirai-border bg-mirai-surface px-2.5 py-0.5 text-xs font-bold text-mirai-text">
                            得票数：{formattedVotes}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-mirai-text-secondary">
                        <span>
                          推薦・支持：
                          {candidate.party_support || "無所属・未公表"}
                        </span>
                        <span>/</span>
                        <span>
                          情報源：
                          {getPressSourceDisplayLabel(
                            candidate.source_category
                          )}
                        </span>
                      </div>

                      {candidate.profile_summary && (
                        <p className="text-sm leading-relaxed text-mirai-text-secondary line-clamp-3">
                          {candidate.profile_summary}
                        </p>
                      )}

                      {candidate.policy_tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {candidate.policy_tags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-full bg-mirai-surface-tag px-2.5 py-0.5 text-xs text-mirai-text-secondary"
                            >
                              #{tag}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        {candidate.gazette_url && (
                          <Button asChild size="sm" variant="outline">
                            <a
                              href={candidate.gazette_url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <FileText
                                aria-hidden="true"
                                className="size-3.5"
                              />
                              選挙公報PDF
                              <ExternalLink
                                aria-hidden="true"
                                className="size-3"
                              />
                            </a>
                          </Button>
                        )}
                        {candidate.social_links.map((link, idx) => (
                          <Button
                            key={`${link.type}-${idx}`}
                            asChild
                            size="sm"
                            variant="outline"
                          >
                            <a
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {getSocialLabel(link.type, link.label)}
                              <ExternalLink
                                aria-hidden="true"
                                className="size-3"
                              />
                            </a>
                          </Button>
                        ))}
                        <Button asChild size="sm">
                          <Link href={detailHref}>
                            詳細ページを見る
                            <ArrowRight
                              aria-hidden="true"
                              className="size-3.5"
                            />
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* 争点別・方針の横並び比較 */}
      {filteredCandidates.length > 0 && effectiveIssues.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-mirai-text">
            争点・方針の横並び比較
          </h2>
          <p className="text-xs text-mirai-text-muted">
            各争点をクリックすると、全{candidateTerm}
            の主張・出典リンクを開閉できます。
          </p>
          <div className="space-y-3">
            {effectiveIssues.map((issue) => {
              const isOpen = Boolean(openIssues[issue.key]);
              return (
                <div
                  key={issue.key}
                  className="rounded-2xl border border-mirai-border bg-white overflow-hidden"
                >
                  <div className="p-4 flex items-center justify-between gap-3">
                    <span className="font-bold text-mirai-text">
                      {issue.label}
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setOpenIssues((prev) => ({
                          ...prev,
                          [issue.key]: !isOpen,
                        }))
                      }
                    >
                      {isOpen ? "閉じる" : "全員の方針を比較する"}
                      <ChevronDown
                        aria-hidden="true"
                        className={`size-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
                      />
                    </Button>
                  </div>

                  {isOpen && (
                    <div className="border-t border-mirai-border p-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 bg-mirai-surface">
                      {filteredCandidates.map((candidate) => {
                        const answer =
                          candidate.issue_answers[issue.key]?.trim() || "";
                        return (
                          <div
                            key={candidate.id}
                            className="rounded-xl border border-mirai-border bg-white p-4 space-y-2"
                          >
                            <div className="font-bold text-sm text-mirai-text">
                              {candidate.name}
                            </div>
                            <p className="text-xs leading-relaxed text-mirai-text-secondary whitespace-pre-wrap">
                              {answer || "（未公表）"}
                            </p>
                            {candidate.press_sources.length > 0 && (
                              <div className="pt-2 border-t border-mirai-border flex flex-wrap gap-2">
                                {candidate.press_sources.map((src, sIdx) => (
                                  <a
                                    key={`${src.url}-${sIdx}`}
                                    href={src.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] text-primary-accent hover:underline"
                                  >
                                    {src.title}
                                    <ExternalLink
                                      aria-hidden="true"
                                      className="size-3"
                                    />
                                  </a>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 匿名AIインタビュー＋みんなの生の声（一体カード） */}
      {(hasPublicInterview || voices.length > 0) && (
        <section className="rounded-2xl border border-mirai-border bg-white overflow-hidden">
          {hasPublicInterview && (
            <div className="bg-mirai-surface-warm p-6 sm:p-8 space-y-4">
              <div className="space-y-2">
                <span className="inline-flex items-center rounded-full bg-primary/15 px-3 py-1 text-xs font-bold text-primary-accent">
                  匿名AIインタビュー
                </span>
                <h2 className="text-lg sm:text-xl font-bold text-mirai-text">
                  匿名AIインタビュー：選挙や{siteConfig.municipalityKind}
                  政への声を聞かせてください
                </h2>
                <p className="text-sm leading-relaxed text-mirai-text-secondary">
                  登録不要・約3〜5分のチャット形式で、投票への思いやまちに期待することを気軽にお話しいただけます。
                </p>
              </div>
              <div>
                <Button asChild className="rounded-full">
                  <Link href={`/elections/${setting.slug}/interview`}>
                    <span>AIインタビューに答える</span>
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                </Button>
              </div>
            </div>
          )}

          {voices.length > 0 && (
            <div
              className={`p-6 sm:p-8 space-y-4 ${
                hasPublicInterview ? "border-t border-mirai-border" : ""
              }`}
            >
              <div className="flex items-center gap-2">
                <MessageSquareQuote
                  aria-hidden="true"
                  className="size-5 text-primary-accent"
                />
                <h3 className="text-base sm:text-lg font-bold text-mirai-text">
                  みんなの生の声（{voices.length}件）
                </h3>
              </div>

              <div className="space-y-3">
                {(showAllVoices
                  ? voices
                  : voices.slice(0, INITIAL_VOICE_LIMIT)
                ).map((voice) => {
                  const meta = [
                    voice.roleLabel?.trim(),
                    voice.municipalityConnectionLabel?.trim(),
                  ]
                    .filter(Boolean)
                    .join(" / ");
                  return (
                    <Link
                      key={voice.reportId}
                      href={`/report/${voice.reportId}`}
                      className="block rounded-xl border border-mirai-border bg-mirai-surface p-4 space-y-1.5 hover:border-primary-accent transition-colors"
                    >
                      {meta && (
                        <div className="text-xs font-semibold text-primary-accent">
                          {meta}
                        </div>
                      )}
                      <p className="text-sm leading-relaxed text-mirai-text line-clamp-3">
                        {voice.summary}
                      </p>
                    </Link>
                  );
                })}
              </div>

              {voices.length > INITIAL_VOICE_LIMIT && (
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowAllVoices((prev) => !prev)}
                  >
                    {showAllVoices ? (
                      <>
                        <span>閉じる</span>
                        <ChevronUp aria-hidden="true" className="size-4" />
                      </>
                    ) : (
                      <>
                        <span>
                          続きを見る（残り
                          {voices.length - INITIAL_VOICE_LIMIT}件）
                        </span>
                        <ChevronDown aria-hidden="true" className="size-4" />
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* 議会情報への導線枠 */}
      <section className="rounded-2xl border border-mirai-border bg-mirai-surface-warm p-6 space-y-3">
        <h2 className="text-lg font-bold text-mirai-text">
          {siteConfig.councilName}のこれまでの議論もあわせて確認する
        </h2>
        <p className="text-sm text-mirai-text-secondary">
          本会議・委員会の議事録要約や一般質問、注目議案の解説もご覧いただけます。
        </p>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="outline">
            <Link href="/committees">本会議・委員会の議事録</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/general-questions">一般質問（質問と市のこたえ）</Link>
          </Button>
          <Button asChild size="sm" variant="outline">
            <Link href="/bills">議案一覧</Link>
          </Button>
        </div>
      </section>
    </Container>
  );
}
