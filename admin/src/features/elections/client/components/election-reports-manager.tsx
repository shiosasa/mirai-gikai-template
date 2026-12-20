"use client";

import { ChevronDown, ChevronUp, Eye, EyeOff, Star } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  toggleElectionReportFeaturedAction,
  updateElectionReportVisibilityAction,
} from "../../server/actions/election-actions";
import type { ElectionInterviewReportItem } from "../../server/repositories/election-repository";

type Props = {
  slug: string;
  initialReports: ElectionInterviewReportItem[];
};

export function ElectionReportsManager({ slug, initialReports }: Props) {
  const [reports, setReports] =
    useState<ElectionInterviewReportItem[]>(initialReports);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);

  const handleToggleVisibility = async (
    report: ElectionInterviewReportItem
  ) => {
    const next = !report.is_public_by_admin;
    setPendingId(report.id);
    try {
      await updateElectionReportVisibilityAction(report.id, next, slug);
      setReports((prev) =>
        prev.map((item) =>
          item.id === report.id ? { ...item, is_public_by_admin: next } : item
        )
      );
      toast.success(
        next ? "管理者公開を承認しました" : "管理者公開を非承認にしました"
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "公開設定の更新に失敗しました"
      );
    } finally {
      setPendingId(null);
    }
  };

  const handleToggleFeatured = async (report: ElectionInterviewReportItem) => {
    const next = !report.topic_voice_featured_at;
    setPendingId(report.id);
    try {
      await toggleElectionReportFeaturedAction(report.id, next, slug);
      setReports((prev) =>
        prev.map((item) =>
          item.id === report.id
            ? {
                ...item,
                topic_voice_featured_at: next ? new Date().toISOString() : null,
                is_public_by_admin: next ? true : item.is_public_by_admin,
              }
            : item
        )
      );
      toast.success(
        next
          ? "特設ページの「みんなの生の声」に掲載しました"
          : "「みんなの生の声」から外しました"
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "掲載設定の更新に失敗しました"
      );
    } finally {
      setPendingId(null);
    }
  };

  if (reports.length === 0) {
    return (
      <div className="rounded-xl border bg-white p-8 text-center text-sm text-muted-foreground">
        この選挙に対するAIインタビュー回答はまだありません。
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reports.map((report) => {
        const isExpanded = Boolean(expandedIds[report.id]);
        const isFeatured = Boolean(report.topic_voice_featured_at);
        const isBusy = pendingId === report.id;

        return (
          <div
            key={report.id}
            className="rounded-xl border bg-white p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-sm text-gray-900">
                    {report.nickname?.trim() || "匿名回答者"}
                  </span>
                  {report.role_title && (
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-gray-700">
                      {report.role_title}
                    </span>
                  )}
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-medium ${
                      report.is_public_by_user
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-gray-600"
                    }`}
                  >
                    本人公開同意:{" "}
                    {report.is_public_by_user ? "同意あり" : "非公開希望"}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-medium ${
                      report.is_public_by_admin
                        ? "bg-blue-50 text-blue-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    管理者承認:{" "}
                    {report.is_public_by_admin ? "承認済" : "未承認"}
                  </span>
                  {isFeatured && (
                    <span className="rounded-full bg-primary/15 px-2.5 py-0.5 font-semibold text-primary">
                      みんなの生の声 掲載中
                    </span>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  回答日時:{" "}
                  {new Date(report.created_at).toLocaleString("ja-JP")}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={report.is_public_by_admin ? "outline" : "default"}
                  disabled={isBusy}
                  onClick={() => handleToggleVisibility(report)}
                >
                  {report.is_public_by_admin ? (
                    <>
                      <EyeOff className="size-4" />
                      <span>公開承認を取り消す</span>
                    </>
                  ) : (
                    <>
                      <Eye className="size-4" />
                      <span>管理者公開を承認する</span>
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={isFeatured ? "default" : "outline"}
                  disabled={isBusy || !report.is_public_by_user}
                  onClick={() => handleToggleFeatured(report)}
                  title={
                    !report.is_public_by_user
                      ? "本人の公開同意がない回答は掲載できません"
                      : undefined
                  }
                >
                  <Star className="size-4" />
                  <span>
                    {isFeatured
                      ? "みんなの生の声から外す"
                      : "みんなの生の声に掲載する"}
                  </span>
                </Button>
              </div>
            </div>

            <div className="rounded-lg bg-gray-50 p-4 space-y-1">
              <div className="text-xs font-semibold text-gray-600">
                AI要約サマリー
              </div>
              <p className="text-sm leading-relaxed text-gray-900 whitespace-pre-wrap">
                {report.summary || "（要約なし）"}
              </p>
            </div>

            <div>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() =>
                  setExpandedIds((prev) => ({
                    ...prev,
                    [report.id]: !isExpanded,
                  }))
                }
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="size-4" />
                    <span>
                      やり取り全文を閉じる（{report.messages.length}件）
                    </span>
                  </>
                ) : (
                  <>
                    <ChevronDown className="size-4" />
                    <span>
                      やり取り全文を見る（{report.messages.length}件）
                    </span>
                  </>
                )}
              </Button>

              {isExpanded && (
                <div className="mt-3 space-y-2 rounded-lg border p-4 bg-white">
                  {report.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-lg p-3 text-sm ${
                        msg.role === "user"
                          ? "bg-primary/5 ml-6"
                          : "bg-gray-50 mr-6"
                      }`}
                    >
                      <div className="text-[11px] font-semibold text-gray-500 mb-1">
                        {msg.role === "user" ? "回答者" : "AIインタビュアー"}
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed text-gray-800">
                        {msg.content}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
