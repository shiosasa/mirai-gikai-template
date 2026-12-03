"use client";

import {
  type HomepageContent,
  type HomepageRecord,
  isPlenaryOnlyMinutes,
} from "@mirai-gikai/shared/homepage/content";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export function MinutesModeToggle({
  initial,
  onSave,
}: {
  initial: HomepageRecord;
  onSave: (
    content: HomepageContent,
    revision: number
  ) => Promise<{ data?: HomepageRecord; error?: string }>;
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(initial);
  const [plenaryOnly, setPlenaryOnly] = useState(
    isPlenaryOnlyMinutes(initial.content)
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const dirty = plenaryOnly !== isPlenaryOnlyMinutes(saved.content);

  async function saveMode() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const nextContent: HomepageContent = {
        ...saved.content,
        plenaryOnlyMinutes: plenaryOnly ? "true" : "false",
      };
      const result = await onSave(nextContent, saved.revision);
      if (!result.data) {
        setError(result.error ?? "設定を保存できませんでした");
        return;
      }
      setSaved(result.data);
      setPlenaryOnly(isPlenaryOnlyMinutes(result.data.content));
      setMessage(
        plenaryOnly
          ? "「本会議のみ（定例会・臨時会）」モードに切り替えました。"
          : "「本会議・委員会」モードに切り替えました。"
      );
      router.refresh();
    } catch {
      setError("設定を保存できませんでした");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-3 rounded-lg border bg-card p-4">
      <h2 className="font-semibold">議事録の表示・区分モード</h2>
      <div className="flex items-start gap-2">
        <Checkbox
          id="plenary-only-minutes"
          checked={plenaryOnly}
          disabled={busy}
          onCheckedChange={(checked) => {
            setPlenaryOnly(checked === true);
            setError("");
            setMessage("");
          }}
        />
        <div className="space-y-1">
          <Label htmlFor="plenary-only-minutes" className="cursor-pointer">
            本会議のみ（定例会・臨時会）として扱う
          </Label>
          <p className="text-xs text-muted-foreground">
            委員会の議事録が公表されていない自治体向けです。有効にすると、会議区分が「定例会」「臨時会」になり、公開サイトの見出し・目次も「定例会・臨時会で話し合われたこと」に切り替わります。
          </p>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        disabled={!dirty || busy}
        onClick={saveMode}
      >
        {busy ? "保存中..." : "表示モードを保存"}
      </Button>
    </section>
  );
}
