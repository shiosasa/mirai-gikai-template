import {
  ELECTION_DIRECT_QUESTIONS,
  ELECTION_SOCIAL_LABELS,
  type ElectionSocialType,
} from "@mirai-gikai/shared/elections/election-constants";
import {
  type ElectionCandidateRecord,
  type ElectionSettingRecord,
  formatDateWithWeekdayJa,
  formatVoteCountJa,
  getCandidateTermByNoticeDate,
  getElectionResultBadgeLabel,
  getPressSourceDisplayLabel,
  resolveEffectiveIssueFields,
} from "@mirai-gikai/shared/elections/election-utils";
import { ArrowLeft, ExternalLink, FileText } from "lucide-react";
import Link from "next/link";
import { Container } from "@/components/layouts/container";
import { Button } from "@/components/ui/button";

function getSocialLabel(type: ElectionSocialType, label?: string): string {
  return label?.trim() || ELECTION_SOCIAL_LABELS[type];
}

export function CandidateDetailView({
  setting,
  candidate,
}: {
  setting: ElectionSettingRecord;
  candidate: ElectionCandidateRecord;
}) {
  const resultBadge = getElectionResultBadgeLabel(candidate.election_result);
  const formattedVotes = formatVoteCountJa(candidate.vote_count);
  const candidateTerm = getCandidateTermByNoticeDate(setting.notice_date);
  const effectiveIssues = resolveEffectiveIssueFields(setting.issue_fields);

  return (
    <Container className="py-8 space-y-6">
      <div>
        <Link
          href={`/elections/${setting.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-accent hover:underline"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          {setting.title}（{candidateTerm}一覧）へ戻る
        </Link>
      </div>

      {/* プロフィール */}
      <section className="rounded-2xl border border-mirai-border bg-white p-6 sm:p-8 space-y-5">
        <div className="flex flex-col sm:flex-row gap-6">
          <div className="w-32 h-32 shrink-0 overflow-hidden rounded-xl border border-mirai-border bg-mirai-surface-grouped flex items-center justify-center">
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

          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold text-mirai-text">
                {candidate.name}
              </h1>
              {candidate.kana && (
                <span className="text-sm text-mirai-text-muted">
                  （{candidate.kana}）
                </span>
              )}
              <span className="rounded-full bg-mirai-surface-grouped px-3 py-0.5 text-xs font-semibold text-mirai-text-secondary">
                {candidate.status}
              </span>
              {candidate.age !== null && (
                <span className="text-sm text-mirai-text-muted">
                  {candidate.age}歳
                </span>
              )}
              {candidate.district && (
                <span className="rounded-full bg-primary/10 px-3 py-0.5 text-xs font-semibold text-primary-accent">
                  {candidate.district}
                </span>
              )}
              {resultBadge && (
                <span className="rounded-full bg-brand px-3 py-0.5 text-xs font-bold text-white">
                  {resultBadge}
                </span>
              )}
              {formattedVotes && (
                <span className="rounded-full border border-mirai-border bg-mirai-surface px-3 py-0.5 text-xs font-bold text-mirai-text">
                  得票数：{formattedVotes}
                </span>
              )}
            </div>

            <div className="text-sm text-mirai-text-secondary space-y-1">
              <p>推薦・支持：{candidate.party_support || "無所属・未公表"}</p>
              <p>
                情報整理の区分：
                {getPressSourceDisplayLabel(candidate.source_category)}
              </p>
            </div>

            {candidate.profile_summary && (
              <p className="text-sm leading-relaxed text-mirai-text-secondary whitespace-pre-wrap">
                {candidate.profile_summary}
              </p>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              {candidate.gazette_url && (
                <Button asChild size="sm" variant="outline">
                  <a
                    href={candidate.gazette_url}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText aria-hidden="true" className="size-3.5" />
                    選挙公報PDF
                    <ExternalLink aria-hidden="true" className="size-3" />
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
                  <a href={link.url} target="_blank" rel="noopener noreferrer">
                    {getSocialLabel(link.type, link.label)}
                    <ExternalLink aria-hidden="true" className="size-3" />
                  </a>
                </Button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 要旨と争点別方針 */}
      <section className="rounded-2xl border border-mirai-border bg-white p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-mirai-text">
            主張・争点別の方針（
            {getPressSourceDisplayLabel(candidate.source_category)}）
          </h2>
          {candidate.gazette_published_at && (
            <span className="text-xs text-mirai-text-muted">
              公報確認日：
              {formatDateWithWeekdayJa(candidate.gazette_published_at)}
            </span>
          )}
        </div>

        {candidate.press_summary && (
          <p className="text-sm leading-relaxed text-mirai-text-secondary whitespace-pre-wrap">
            {candidate.press_summary}
          </p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {effectiveIssues.map((issue) => (
            <div
              key={issue.key}
              className="rounded-xl border border-mirai-border bg-mirai-surface p-4 space-y-1.5"
            >
              <h3 className="text-sm font-bold text-mirai-text">
                {issue.label}
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed text-mirai-text-secondary whitespace-pre-wrap">
                {candidate.issue_answers[issue.key]?.trim() || "（未公表）"}
              </p>
            </div>
          ))}
        </div>

        {candidate.press_sources.length > 0 && (
          <div className="pt-4 border-t border-mirai-border space-y-2">
            <h3 className="text-xs font-bold text-mirai-text-muted">
              出典一覧
            </h3>
            <ul className="space-y-1">
              {candidate.press_sources.map((src, idx) => (
                <li key={`${src.url}-${idx}`}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary-accent hover:underline"
                  >
                    {src.title}
                    {src.date ? `（${src.date}）` : ""}
                    <ExternalLink aria-hidden="true" className="size-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 本人・事務所回答 */}
      <section className="rounded-2xl border border-mirai-border bg-white p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-bold text-mirai-text">
            本人・事務所からの回答
          </h2>
          <span className="rounded-full bg-mirai-surface-grouped px-3 py-1 text-xs font-semibold text-mirai-text-secondary">
            回答状況：{candidate.contact_status}
          </span>
        </div>

        {candidate.direct_headline && (
          <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm font-bold text-mirai-text">
            {candidate.direct_headline}
          </p>
        )}

        <div className="space-y-3">
          {ELECTION_DIRECT_QUESTIONS.map((q) => {
            const ans = candidate.direct_answers[q.key]?.trim();
            return (
              <div
                key={q.key}
                className="rounded-xl border border-mirai-border p-4 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-mirai-text">{q.label}</h3>
                <p className="text-sm leading-relaxed text-mirai-text-secondary whitespace-pre-wrap">
                  {ans || "（未回答）"}
                </p>
              </div>
            );
          })}
        </div>

        {candidate.answered_at && (
          <p className="text-xs text-mirai-text-muted">
            回答日：{formatDateWithWeekdayJa(candidate.answered_at)}
          </p>
        )}
      </section>
    </Container>
  );
}
