import { ExternalLink, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site.config";
import { resolveSessionMinutesDisplay } from "../../shared/utils/session-minutes-display";
import { MinutesContent } from "./minutes-content";

type SessionMinutesSectionProps = {
  session: {
    show_full_text?: boolean | null;
    content?: string | null;
    pdf_url?: string | null;
  };
  councilBaseUrl?: string | null;
};

/**
 * 議事録詳細セクション（設定に応じてPDFリンクまたは本文全文を表示）
 */
export function SessionMinutesSection({
  session,
  councilBaseUrl,
}: SessionMinutesSectionProps) {
  const display = resolveSessionMinutesDisplay(session);

  return (
    <section className="bg-white rounded-lg p-6 border border-mirai-border">
      <h2 className="text-lg font-bold text-mirai-text mb-3">📝 詳細議事録</h2>

      {display.mode === "full_text" ? (
        display.content ? (
          <MinutesContent content={display.content} />
        ) : (
          <p className="text-sm text-mirai-text-muted">
            詳細議事録は準備中です。
          </p>
        )
      ) : display.pdfUrl ? (
        <div className="space-y-3">
          <p className="text-sm text-mirai-text-secondary">
            議事録の全文は、{siteConfig.councilName}
            が公開している公式PDFからご覧いただけます。
          </p>
          <Button asChild variant="outline" className="gap-2">
            <a href={display.pdfUrl} target="_blank" rel="noopener noreferrer">
              <FileText aria-hidden="true" className="size-4" />
              公式議事録PDFを開く
              <ExternalLink aria-hidden="true" className="size-3.5" />
            </a>
          </Button>
        </div>
      ) : (
        <p className="text-sm text-mirai-text-muted">公式PDF準備中</p>
      )}

      {/* 出典情報・検索システムへのリンク */}
      <div className="mt-6 pt-4 border-t border-mirai-border text-xs text-mirai-text-muted flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <span>出典：{siteConfig.councilName}会議録</span>
        {councilBaseUrl && (
          <a
            href={councilBaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary-accent hover:underline inline-flex items-center gap-1 font-medium"
          >
            {siteConfig.councilName}公式サイトより ↗
          </a>
        )}
      </div>
    </section>
  );
}
