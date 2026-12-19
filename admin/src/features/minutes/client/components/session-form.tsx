"use client";

import type { Database } from "@mirai-gikai/supabase";
import { useRouter } from "next/navigation";
import { EditField } from "@/features/content-management/client/components/edit-field";
import { SaveForm } from "@/features/content-management/client/components/save-form";
import {
  sessionInput,
  sessionMetadataInput,
} from "@/features/content-management/shared/utils/content-input";
import { saveSession } from "../../server/actions/save-minutes";
import { SessionMetadata } from "./session-metadata";

type Session = Database["public"]["Tables"]["meeting_sessions"]["Row"];

export function SessionForm({
  meetingId,
  session,
}: {
  meetingId: number;
  session?: Session;
}) {
  const router = useRouter();
  const metadata = sessionMetadataInput.safeParse({
    attendees: session?.attendees ?? null,
    bills: session?.bills ?? null,
  });
  if (!metadata.success) {
    return (
      <p role="alert" className="text-destructive">
        出席者・議案データの形式を確認できませんでした。既存情報を失わないよう編集を停止しています。データの形式を確認してください。
      </p>
    );
  }
  return (
    <SaveForm
      label={session ? "議事録を保存" : "開催日と議事録を追加"}
      confirmMessage="この議事録には下書き状態がありません。原文・発言者・数字・議案との対応を確認済みですか？保存すると公開サイトに反映されます。"
      save={async (data) => {
        const rawMetadata = data.get("metadata");
        if (typeof rawMetadata !== "string")
          throw new Error("出席者・議案を読み取れませんでした");
        const input = sessionInput.parse({
          ...Object.fromEntries(data),
          show_full_text: data.get("show_full_text") === "on",
          ...sessionMetadataInput.parse(JSON.parse(rawMetadata)),
        });
        const id = await saveSession(meetingId, session?.id ?? null, input);
        if (!session) router.push(`/minutes/${meetingId}/sessions/${id}`);
      }}
    >
      <EditField
        name="session_title"
        label="開催日の見出し"
        value={session?.session_title}
        required
      />
      <EditField
        name="date"
        label="開催日"
        type="date"
        value={session?.date}
        required
      />
      <EditField
        name="summary"
        label="かんたんな要約"
        value={session?.summary}
        multiline
      />
      <EditField
        name="detailed_summary"
        label="詳細な要約"
        value={session?.detailed_summary}
        multiline
        hint="未登録なら、公開画面ではかんたんな要約を残して準備中と表示します。"
      />
      <EditField
        name="decisions"
        label="決定事項"
        value={session?.decisions}
        multiline
      />
      <EditField
        name="pdf_url"
        label="公式議事録PDF URL"
        type="url"
        value={session?.pdf_url}
        hint="公開画面でPDFリンクを表示する場合に入力してください（空欄可）。"
      />
      <div className="rounded-lg border p-4 space-y-2">
        <label className="flex items-center gap-2.5 text-sm font-medium cursor-pointer">
          <input
            type="checkbox"
            name="show_full_text"
            defaultChecked={Boolean(session?.show_full_text)}
            className="h-4 w-4 rounded border-gray-300"
          />
          <span>
            本文のまるまんま表示（ONで原文全文を表示 / OFFでPDFリンク）
          </span>
        </label>
        <p className="text-xs text-muted-foreground">
          デフォルト（OFF）では本文全文を公開せず、公式議事録PDFへのリンクを表示します。
        </p>
      </div>
      <SessionMetadata initial={metadata.data} />
      <EditField
        name="content"
        label="詳細議事録（原文）"
        value={session?.content}
        multiline
        hint="要約・議案詳細・一般質問を作成する際の参照用としても保持されます。本文表示がOFFの場合は公開画面に表示されません。"
      />
    </SaveForm>
  );
}
