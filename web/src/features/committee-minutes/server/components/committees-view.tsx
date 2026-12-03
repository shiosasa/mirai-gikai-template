import "server-only";
import { ChevronRight, Landmark } from "lucide-react";
import Link from "next/link";
import { PhotoBackground } from "@/components/layouts/photo-background";
import { siteConfig } from "@/config/site.config";
import { NewPostBadge } from "@/features/new-posts/client/components/new-post-provider";
import { buildCommitteesIntro } from "../../shared/utils/build-committees-intro";
import type { MeetingArchive } from "../repositories/meeting-repository";

type Props = {
  plenaryMeetings: MeetingArchive[];
  allCommitteeMeetings: MeetingArchive[];
  billPickupCount: number;
  plenaryOnly?: boolean;
};

function isExtraordinaryMeeting(meeting: MeetingArchive): boolean {
  return (
    meeting.meetingType === "臨時会" ||
    (meeting.meetingType === "本会議" && meeting.title.includes("臨時"))
  );
}

export function CommitteesView({
  plenaryMeetings,
  allCommitteeMeetings,
  billPickupCount,
  plenaryOnly = false,
}: Props) {
  // 委員会を一意な名前でグループ化
  const uniqueCommittees = Array.from(
    new Map(allCommitteeMeetings.map((m) => [m.title, m]))
  ).map(([_, meeting]) => meeting);

  // 委員会を種別でソート：常任委員会 → 特別委員会
  const sortedCommittees = uniqueCommittees.sort((a, b) => {
    const aIsStanding = a.title.includes("常任");
    const bIsStanding = b.title.includes("常任");

    // 常任委員会を先に（true > false）
    if (aIsStanding !== bIsStanding) {
      return aIsStanding ? -1 : 1;
    }

    // 同じ種別なら名前順
    return a.title.localeCompare(b.title, "ja");
  });

  const visibleCommittees = plenaryOnly ? [] : sortedCommittees;
  const hasContent = plenaryMeetings.length > 0 || visibleCommittees.length > 0;
  // 自治体によっては本会議だけ（または委員会だけ）の議事録しか入手できないため、説明文を合わせる
  const hasPlenary = plenaryMeetings.length > 0;
  const hasCommittees = visibleCommittees.length > 0;
  const regularMeetings = plenaryMeetings.filter(
    (meeting) => !isExtraordinaryMeeting(meeting)
  );
  const extraordinaryMeetings = plenaryMeetings.filter(isExtraordinaryMeeting);
  const introText = buildCommitteesIntro({
    councilName: siteConfig.councilName,
    hasPlenary,
    hasCommittees,
    plenaryOnly,
  });

  return (
    <div className="flex flex-col gap-10">
      <header className="relative isolate overflow-hidden rounded-2xl px-6 py-6 flex flex-col gap-3">
        <PhotoBackground variant="contain" tone="pink" />
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary-accent bg-white/70 rounded-full px-3 py-1 w-fit">
          <Landmark className="w-3.5 h-3.5" />
          {plenaryOnly
            ? "定例会・臨時会アーカイブ"
            : "本会議・委員会アーカイブ"}
        </span>
        <h1 className="text-xl sm:text-2xl font-bold text-mirai-text leading-snug">
          {plenaryOnly
            ? "定例会・臨時会で話し合われたこと"
            : "本会議・委員会で話し合われたこと"}
        </h1>
        <p className="text-sm text-mirai-text-secondary leading-relaxed">
          {introText}
        </p>
      </header>

      {!hasContent && (
        <p className="text-sm text-mirai-text-muted">
          {plenaryOnly
            ? "定例会・臨時会の記録は準備中です。"
            : "本会議・委員会の記録は準備中です。"}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {billPickupCount > 0 && (
          <Link href="/committees/bill-pickups">
            <div className="flex h-full items-center justify-between gap-2 rounded-2xl border border-mirai-border bg-white p-6 transition-all duration-200 hover:border-primary/50 hover:shadow-md">
              <div>
                <div className="mb-2 text-xs text-mirai-text-muted">
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800">
                    議案一覧
                  </span>
                </div>
                <div className="text-lg font-bold text-mirai-text">
                  議案ピックアップ
                </div>
                <div className="mt-1 text-xs text-mirai-text-muted">
                  {billPickupCount}件の議案
                </div>
              </div>
              <ChevronRight className="w-5 h-5 shrink-0 text-primary-accent" />
            </div>
          </Link>
        )}
        {/* 本会議への入り口（本会議のみモード時は定例会・臨時会に分けて表示） */}
        {plenaryOnly ? (
          <>
            {regularMeetings.length > 0 && (
              <Link href="/committees/plenary?type=定例会">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-mirai-border bg-white p-6 hover:border-primary/50 hover:shadow-md transition-all duration-200 h-full">
                  <div>
                    <div className="text-xs text-mirai-text-muted mb-2">
                      <span className="text-xs text-white bg-red-500 rounded-full px-2 py-0.5 font-medium">
                        定例会
                      </span>
                    </div>
                    <div className="font-bold text-mirai-text text-lg">
                      <NewPostBadge
                        contentType="meeting_sessions"
                        contentId={regularMeetings.flatMap((meeting) =>
                          meeting.sessions.map((session) => session.id)
                        )}
                      />
                      定例会
                    </div>
                    <div className="mt-1 text-xs text-mirai-text-muted">
                      {regularMeetings.length}件の開催記録
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 shrink-0 text-primary-accent" />
                </div>
              </Link>
            )}
            {extraordinaryMeetings.length > 0 && (
              <Link href="/committees/plenary?type=臨時会">
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-mirai-border bg-white p-6 hover:border-primary/50 hover:shadow-md transition-all duration-200 h-full">
                  <div>
                    <div className="text-xs text-mirai-text-muted mb-2">
                      <span className="text-xs text-white bg-red-500 rounded-full px-2 py-0.5 font-medium">
                        臨時会
                      </span>
                    </div>
                    <div className="font-bold text-mirai-text text-lg">
                      <NewPostBadge
                        contentType="meeting_sessions"
                        contentId={extraordinaryMeetings.flatMap((meeting) =>
                          meeting.sessions.map((session) => session.id)
                        )}
                      />
                      臨時会
                    </div>
                    <div className="mt-1 text-xs text-mirai-text-muted">
                      {extraordinaryMeetings.length}件の開催記録
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 shrink-0 text-primary-accent" />
                </div>
              </Link>
            )}
          </>
        ) : (
          plenaryMeetings.length > 0 && (
            <Link href={`/committees/plenary`}>
              <div className="flex items-center justify-between gap-2 rounded-2xl border border-mirai-border bg-white p-6 hover:border-primary/50 hover:shadow-md transition-all duration-200 h-full">
                <div>
                  <div className="text-xs text-mirai-text-muted mb-2">
                    <span className="text-xs text-white bg-red-500 rounded-full px-2 py-0.5 font-medium">
                      本会議
                    </span>
                  </div>
                  <div className="font-bold text-mirai-text text-lg">
                    <NewPostBadge
                      contentType="meeting_sessions"
                      contentId={plenaryMeetings.flatMap((meeting) =>
                        meeting.sessions.map((session) => session.id)
                      )}
                    />
                    本会議
                  </div>
                  <div className="mt-1 text-xs text-mirai-text-muted">
                    {plenaryMeetings.length}件の開催記録
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 shrink-0 text-primary-accent" />
              </div>
            </Link>
          )
        )}

        {/* 各委員会への入り口（常任→特別の順） */}
        {visibleCommittees.map((meeting) => (
          <Link key={meeting.id} href={`/committees/committee/${meeting.id}`}>
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-mirai-border bg-white p-6 hover:border-primary/50 hover:shadow-md transition-all duration-200 h-full">
              <div>
                <div className="text-xs text-mirai-text-muted mb-2">
                  <span className="text-xs text-primary-accent bg-mirai-gradient-end rounded-full px-2 py-0.5 font-medium">
                    委員会
                  </span>
                </div>
                <div className="font-bold text-mirai-text text-lg">
                  <NewPostBadge
                    contentType="meeting_sessions"
                    contentId={meeting.sessions.map((session) => session.id)}
                  />
                  {meeting.title}
                </div>
                <div className="mt-1 text-xs text-mirai-text-muted">
                  {meeting.sessions.length}件の開催記録
                </div>
              </div>
              <ChevronRight className="w-5 h-5 shrink-0 text-primary-accent" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
