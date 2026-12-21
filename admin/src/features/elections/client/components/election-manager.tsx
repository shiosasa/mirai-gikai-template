"use client";

import {
  DEFAULT_ELECTION_ISSUE_FIELDS,
  DEFAULT_ELECTION_POLICY_NOTE,
  ELECTION_CANDIDATE_STATUSES,
  ELECTION_CONTACT_STATUSES,
  ELECTION_DIRECT_QUESTIONS,
  ELECTION_RESULT_LABELS,
  ELECTION_RESULTS,
  ELECTION_SOCIAL_LABELS,
  ELECTION_SOCIAL_TYPES,
  ELECTION_SOURCE_CATEGORIES,
  ELECTION_SOURCE_CATEGORY_LABELS,
  type ElectionIssueField,
  type ElectionSocialType,
} from "@mirai-gikai/shared/elections/election-constants";
import {
  type ElectionCandidateRecord,
  type ElectionPressSource,
  type ElectionSettingRecord,
  type ElectionSocialLink,
  formatVoteCountJa,
  getElectionResultBadgeLabel,
  resolveEffectiveIssueFields,
} from "@mirai-gikai/shared/elections/election-utils";
import {
  Eye,
  EyeOff,
  MessageSquareText,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { uploadHomepageImage } from "@/features/homepage/server/actions/upload-homepage-image";
import {
  deleteElectionCandidateAction,
  loadElectionCandidatesAction,
  saveElectionCandidateAction,
  saveElectionSettingAction,
  toggleElectionCandidatePublishAction,
  toggleElectionInterviewStatusAction,
} from "../../server/actions/election-actions";

type Props = {
  initialSettings: ElectionSettingRecord[];
  initialCandidates: ElectionCandidateRecord[];
  initialInterviewStatusMap?: Record<string, "public" | "closed">;
};

type CandidateTab = "basic" | "social" | "ai" | "direct";

type SettingFormState = {
  id?: string;
  slug: string;
  title: string;
  is_published: boolean;
  show_on_top: boolean;
  notice_date: string;
  early_voting_start: string;
  early_voting_end: string;
  voting_date: string;
  policy_note: string;
  issue_fields: ElectionIssueField[];
};

type CandidateFormState = {
  id?: string;
  election_id: string;
  election_slug: string;
  district: string;
  name: string;
  kana: string;
  age: string;
  status: (typeof ELECTION_CANDIDATE_STATUSES)[number];
  party_support: string;
  profile_summary: string;
  policy_tags_text: string;
  avatar_url: string;
  social_links: ElectionSocialLink[];
  source_category: (typeof ELECTION_SOURCE_CATEGORIES)[number];
  gazette_url: string;
  gazette_published_at: string;
  press_summary: string;
  press_sources: ElectionPressSource[];
  is_ai_summarized: boolean;
  issue_answers: Record<string, string>;
  contact_status: (typeof ELECTION_CONTACT_STATUSES)[number];
  direct_headline: string;
  direct_answers: Record<string, string>;
  answered_at: string;
  official_url: string;
  sns_url: string;
  source_note: string;
  election_result: (typeof ELECTION_RESULTS)[number];
  vote_count: string;
  is_published: boolean;
};

function toSettingForm(setting?: ElectionSettingRecord): SettingFormState {
  if (!setting) {
    return {
      slug: "",
      title: "",
      is_published: false,
      show_on_top: false,
      notice_date: "",
      early_voting_start: "",
      early_voting_end: "",
      voting_date: "",
      policy_note: DEFAULT_ELECTION_POLICY_NOTE,
      issue_fields: [...DEFAULT_ELECTION_ISSUE_FIELDS],
    };
  }
  return {
    id: setting.id,
    slug: setting.slug,
    title: setting.title,
    is_published: setting.is_published,
    show_on_top: setting.show_on_top,
    notice_date: setting.notice_date ?? "",
    early_voting_start: setting.early_voting_start ?? "",
    early_voting_end: setting.early_voting_end ?? "",
    voting_date: setting.voting_date ?? "",
    policy_note: setting.policy_note,
    issue_fields:
      setting.issue_fields.length > 0
        ? setting.issue_fields
        : [...DEFAULT_ELECTION_ISSUE_FIELDS],
  };
}

function toCandidateForm(
  electionId: string,
  electionSlug: string,
  candidate?: ElectionCandidateRecord
): CandidateFormState {
  if (!candidate) {
    return {
      election_id: electionId,
      election_slug: electionSlug,
      district: "",
      name: "",
      kana: "",
      age: "",
      status: "新人",
      party_support: "",
      profile_summary: "",
      policy_tags_text: "",
      avatar_url: "",
      social_links: [],
      source_category: "press",
      gazette_url: "",
      gazette_published_at: "",
      press_summary: "",
      press_sources: [],
      is_ai_summarized: false,
      issue_answers: {},
      contact_status: "未依頼",
      direct_headline: "",
      direct_answers: {},
      answered_at: "",
      official_url: "",
      sns_url: "",
      source_note: "",
      election_result: "none",
      vote_count: "",
      is_published: false,
    };
  }
  return {
    id: candidate.id,
    election_id: candidate.election_id,
    election_slug: candidate.election_slug,
    district: candidate.district ?? "",
    name: candidate.name,
    kana: candidate.kana,
    age: candidate.age === null ? "" : String(candidate.age),
    status: candidate.status,
    party_support: candidate.party_support,
    profile_summary: candidate.profile_summary,
    policy_tags_text: candidate.policy_tags.join(", "),
    avatar_url: candidate.avatar_url ?? "",
    social_links: candidate.social_links,
    source_category: candidate.source_category,
    gazette_url: candidate.gazette_url ?? "",
    gazette_published_at: candidate.gazette_published_at ?? "",
    press_summary: candidate.press_summary,
    press_sources: candidate.press_sources,
    is_ai_summarized: candidate.is_ai_summarized,
    issue_answers: candidate.issue_answers,
    contact_status: candidate.contact_status,
    direct_headline: candidate.direct_headline,
    direct_answers: candidate.direct_answers,
    answered_at: candidate.answered_at ?? "",
    official_url: candidate.official_url ?? "",
    sns_url: candidate.sns_url ?? "",
    source_note: candidate.source_note ?? "",
    election_result: candidate.election_result,
    vote_count:
      candidate.vote_count === null ? "" : String(candidate.vote_count),
    is_published: candidate.is_published,
  };
}

export function ElectionManager({
  initialSettings,
  initialCandidates,
  initialInterviewStatusMap = {},
}: Props) {
  const [settings, setSettings] =
    useState<ElectionSettingRecord[]>(initialSettings);
  const [interviewStatusMap, setInterviewStatusMap] = useState<
    Record<string, "public" | "closed">
  >(initialInterviewStatusMap);
  const [isTogglingInterview, setIsTogglingInterview] = useState(false);
  const [selectedElectionId, setSelectedElectionId] = useState<string>(
    initialSettings[0]?.id ?? ""
  );
  const [settingForm, setSettingForm] = useState<SettingFormState>(() =>
    toSettingForm(initialSettings[0])
  );
  const [candidates, setCandidates] =
    useState<ElectionCandidateRecord[]>(initialCandidates);
  const [editingCandidate, setEditingCandidate] =
    useState<CandidateFormState | null>(null);
  const [activeTab, setActiveTab] = useState<CandidateTab>("basic");
  const [isSavingSetting, setIsSavingSetting] = useState(false);
  const [isSavingCandidate, setIsSavingCandidate] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [aiSourceText, setAiSourceText] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const selectedSetting = settings.find((s) => s.id === selectedElectionId);
  const effectiveIssues = resolveEffectiveIssueFields(settingForm.issue_fields);

  const handleSelectElection = async (electionId: string) => {
    setSelectedElectionId(electionId);
    setEditingCandidate(null);
    const target = settings.find((s) => s.id === electionId);
    setSettingForm(toSettingForm(target));
    if (electionId) {
      try {
        const loaded = await loadElectionCandidatesAction(electionId);
        setCandidates(loaded);
      } catch (err) {
        toast.error(
          err instanceof Error ? err.message : "候補者の読み込みに失敗しました"
        );
      }
    } else {
      setCandidates([]);
    }
  };

  const handleStartNewElection = () => {
    setSelectedElectionId("");
    setSettingForm(toSettingForm(undefined));
    setCandidates([]);
    setEditingCandidate(null);
  };

  const handleSaveSetting = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingSetting(true);
    try {
      const saved = await saveElectionSettingAction(settingForm);
      setSettings((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        return exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev];
      });
      setSelectedElectionId(saved.id);
      setSettingForm(toSettingForm(saved));
      toast.success("選挙設定を保存しました");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "選挙設定の保存に失敗しました"
      );
    } finally {
      setIsSavingSetting(false);
    }
  };

  const handleSaveCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCandidate) return;
    setIsSavingCandidate(true);
    try {
      const policyTags = editingCandidate.policy_tags_text
        .split(/[,、]/)
        .map((t) => t.trim())
        .filter(Boolean);
      const saved = await saveElectionCandidateAction({
        ...editingCandidate,
        age:
          editingCandidate.age.trim() === ""
            ? null
            : Number(editingCandidate.age),
        vote_count:
          editingCandidate.vote_count.trim() === ""
            ? null
            : Number(editingCandidate.vote_count),
        policy_tags: policyTags,
      });
      const reloaded = await loadElectionCandidatesAction(saved.election_id);
      setCandidates(reloaded);
      setEditingCandidate(null);
      toast.success("候補者情報を保存しました");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "候補者の保存に失敗しました"
      );
    } finally {
      setIsSavingCandidate(false);
    }
  };

  const handleDeleteCandidate = async (candidate: ElectionCandidateRecord) => {
    if (!confirm(`「${candidate.name}」を削除しますか？`)) return;
    try {
      await deleteElectionCandidateAction(candidate.id);
      setCandidates((prev) => prev.filter((c) => c.id !== candidate.id));
      toast.success("候補者を削除しました");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "候補者の削除に失敗しました"
      );
    }
  };

  const handleTogglePublished = async (candidate: ElectionCandidateRecord) => {
    try {
      const next = !candidate.is_published;
      await toggleElectionCandidatePublishAction(candidate.id, next);
      setCandidates((prev) =>
        prev.map((c) =>
          c.id === candidate.id ? { ...c, is_published: next } : c
        )
      );
      toast.success(next ? "公開しました" : "非公開にしました");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "公開状態の更新に失敗しました"
      );
    }
  };

  const handleAvatarUpload = async (file: File) => {
    if (!editingCandidate) return;
    setIsUploadingAvatar(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const result = await uploadHomepageImage(formData);
      if ("error" in result && result.error) {
        toast.error(result.error);
        return;
      }
      if ("url" in result && result.url) {
        setEditingCandidate({ ...editingCandidate, avatar_url: result.url });
        toast.success("似顔絵画像をアップロードしました");
      }
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "画像アップロードに失敗しました"
      );
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  const handleGenerateAiDraft = async () => {
    if (!editingCandidate) return;
    setIsGeneratingAi(true);
    try {
      const response = await fetch("/api/election/summarize-draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateName: editingCandidate.name || "候補者",
          sourceCategory: editingCandidate.source_category,
          sourceText: aiSourceText,
          issueFields: effectiveIssues,
        }),
      });
      const json = (await response.json()) as {
        error?: string;
        profile_summary?: string;
        press_summary?: string;
        policy_tags?: string[];
        issue_answers?: Record<string, string>;
      };
      if (!response.ok) {
        throw new Error(json.error || "AI下書き生成に失敗しました");
      }
      setEditingCandidate({
        ...editingCandidate,
        profile_summary:
          json.profile_summary || editingCandidate.profile_summary,
        press_summary: json.press_summary || editingCandidate.press_summary,
        policy_tags_text:
          json.policy_tags && json.policy_tags.length > 0
            ? json.policy_tags.join(", ")
            : editingCandidate.policy_tags_text,
        issue_answers: {
          ...editingCandidate.issue_answers,
          ...(json.issue_answers ?? {}),
        },
        is_ai_summarized: true,
      });
      toast.success("AI下書きを生成しました（内容を確認して保存してください）");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "AI下書きの生成に失敗しました"
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* 選挙選択・新規作成バー */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="election-selector"
            className="text-sm font-semibold text-gray-700"
          >
            編集対象の選挙:
          </label>
          <select
            id="election-selector"
            value={selectedElectionId}
            onChange={(e) => handleSelectElection(e.target.value)}
            className="rounded-lg border px-3 py-2 text-sm bg-white"
          >
            {settings.length === 0 && (
              <option value="">（新規選挙を作成してください）</option>
            )}
            {settings.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title}（{s.slug}）
                {s.is_published ? " [公開中]" : " [非公開]"}
              </option>
            ))}
          </select>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleStartNewElection}
        >
          <Plus className="size-4" />
          新規選挙を追加
        </Button>
      </div>

      {/* 選挙設定フォーム */}
      <form
        onSubmit={handleSaveSetting}
        className="rounded-xl border bg-white p-6 space-y-5"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold">
            {settingForm.id ? "選挙設定の編集" : "新規選挙の作成"}
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settingForm.is_published}
                onChange={(e) =>
                  setSettingForm({
                    ...settingForm,
                    is_published: e.target.checked,
                  })
                }
              />
              <span>特設ページを公開する</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settingForm.show_on_top}
                onChange={(e) =>
                  setSettingForm({
                    ...settingForm,
                    show_on_top: e.target.checked,
                  })
                }
              />
              <span>トップページに導線バナーを表示</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          <div>
            <label htmlFor="setting-slug" className="block font-medium mb-1">
              URLスラッグ（半角小文字英数字とハイフン）*
            </label>
            <input
              id="setting-slug"
              type="text"
              required
              disabled={Boolean(settingForm.id)}
              placeholder="city-council-2026"
              value={settingForm.slug}
              onChange={(e) =>
                setSettingForm({ ...settingForm, slug: e.target.value })
              }
              className="w-full rounded-lg border px-3 py-2 disabled:bg-gray-100"
            />
          </div>
          <div>
            <label htmlFor="setting-title" className="block font-medium mb-1">
              選挙タイトル *
            </label>
            <input
              id="setting-title"
              type="text"
              required
              placeholder="2026年 市議会議員選挙 特設ページ"
              value={settingForm.title}
              onChange={(e) =>
                setSettingForm({ ...settingForm, title: e.target.value })
              }
              className="w-full rounded-lg border px-3 py-2"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          <div>
            <label htmlFor="setting-notice" className="block font-medium mb-1">
              告示日
            </label>
            <input
              id="setting-notice"
              type="date"
              value={settingForm.notice_date}
              onChange={(e) =>
                setSettingForm({ ...settingForm, notice_date: e.target.value })
              }
              className="w-full rounded-lg border px-3 py-2"
            />
          </div>
          <div>
            <label
              htmlFor="setting-ev-start"
              className="block font-medium mb-1"
            >
              期日前投票 開始日
            </label>
            <input
              id="setting-ev-start"
              type="date"
              value={settingForm.early_voting_start}
              onChange={(e) =>
                setSettingForm({
                  ...settingForm,
                  early_voting_start: e.target.value,
                })
              }
              className="w-full rounded-lg border px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="setting-ev-end" className="block font-medium mb-1">
              期日前投票 終了日
            </label>
            <input
              id="setting-ev-end"
              type="date"
              value={settingForm.early_voting_end}
              onChange={(e) =>
                setSettingForm({
                  ...settingForm,
                  early_voting_end: e.target.value,
                })
              }
              className="w-full rounded-lg border px-3 py-2"
            />
          </div>
          <div>
            <label htmlFor="setting-voting" className="block font-medium mb-1">
              投開票日
            </label>
            <input
              id="setting-voting"
              type="date"
              value={settingForm.voting_date}
              onChange={(e) =>
                setSettingForm({ ...settingForm, voting_date: e.target.value })
              }
              className="w-full rounded-lg border px-3 py-2"
            />
          </div>
        </div>

        {/* 動的争点比較項目 */}
        <div className="space-y-3 rounded-lg border bg-gray-50 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold">
                争点比較項目（issue_fields）
              </h3>
              <p className="text-xs text-muted-foreground">
                候補者の比較表やAI要約で使う争点分野を追加・編集・削除できます。
              </p>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() =>
                setSettingForm({
                  ...settingForm,
                  issue_fields: [
                    ...settingForm.issue_fields,
                    { key: `issue_${Date.now()}`, label: "" },
                  ],
                })
              }
            >
              <Plus className="size-3.5" />
              争点を追加
            </Button>
          </div>
          <div className="space-y-2">
            {settingForm.issue_fields.map((field, index) => (
              <div
                key={`${field.key}-${index}`}
                className="flex flex-wrap items-center gap-2"
              >
                <input
                  type="text"
                  placeholder="キー（半角英数字）"
                  value={field.key}
                  onChange={(e) => {
                    const next = [...settingForm.issue_fields];
                    next[index] = { ...field, key: e.target.value };
                    setSettingForm({ ...settingForm, issue_fields: next });
                  }}
                  className="w-44 rounded-lg border bg-white px-3 py-1.5 text-sm"
                />
                <input
                  type="text"
                  placeholder="争点の表示名（例：子育て・教育）"
                  value={field.label}
                  onChange={(e) => {
                    const next = [...settingForm.issue_fields];
                    next[index] = { ...field, label: e.target.value };
                    setSettingForm({ ...settingForm, issue_fields: next });
                  }}
                  className="flex-1 min-w-48 rounded-lg border bg-white px-3 py-1.5 text-sm"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    setSettingForm({
                      ...settingForm,
                      issue_fields: settingForm.issue_fields.filter(
                        (_, i) => i !== index
                      ),
                    })
                  }
                >
                  <Trash2 className="size-4 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-1.5 text-sm">
          <div className="flex items-center justify-between">
            <label htmlFor="setting-policy-note" className="font-medium">
              掲載基準・中立性ルール
            </label>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() =>
                setSettingForm({
                  ...settingForm,
                  policy_note: DEFAULT_ELECTION_POLICY_NOTE,
                })
              }
            >
              標準テンプレートを挿入
            </Button>
          </div>
          <textarea
            id="setting-policy-note"
            rows={4}
            value={settingForm.policy_note}
            onChange={(e) =>
              setSettingForm({ ...settingForm, policy_note: e.target.value })
            }
            className="w-full rounded-lg border px-3 py-2"
          />
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={isSavingSetting}>
            {isSavingSetting ? "保存中..." : "選挙設定を保存"}
          </Button>
        </div>
      </form>

      {/* 匿名AIインタビュー（みんなの生の声）管理カード */}
      {selectedSetting && (
        <section className="rounded-xl border bg-white p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <MessageSquareText
                aria-hidden="true"
                className="size-5 text-primary"
              />
              <h2 className="text-lg font-bold">
                匿名AIインタビュー（みんなの生の声）
              </h2>
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  interviewStatusMap[selectedSetting.id] === "public"
                    ? "bg-primary/15 text-primary"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {interviewStatusMap[selectedSetting.id] === "public"
                  ? "公開中"
                  : "非公開"}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              公開にすると特設ページ上に匿名AIインタビュー導線が表示され、承認済みの「みんなの生の声」を掲載できます（初回オン時は一括回答モード・初期4問を自動作成します）。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={
                interviewStatusMap[selectedSetting.id] === "public"
                  ? "outline"
                  : "default"
              }
              disabled={isTogglingInterview}
              onClick={async () => {
                const nextStatus =
                  interviewStatusMap[selectedSetting.id] === "public"
                    ? "closed"
                    : "public";
                setIsTogglingInterview(true);
                try {
                  const updated = await toggleElectionInterviewStatusAction(
                    selectedSetting.id,
                    selectedSetting.title,
                    nextStatus
                  );
                  setInterviewStatusMap((prev) => ({
                    ...prev,
                    [selectedSetting.id]: updated,
                  }));
                  toast.success(
                    updated === "public"
                      ? "匿名AIインタビューを公開しました"
                      : "匿名AIインタビューを非公開にしました"
                  );
                } catch (err) {
                  toast.error(
                    err instanceof Error
                      ? err.message
                      : "公開状態の切り替えに失敗しました"
                  );
                } finally {
                  setIsTogglingInterview(false);
                }
              }}
            >
              {isTogglingInterview
                ? "更新中..."
                : interviewStatusMap[selectedSetting.id] === "public"
                  ? "インタビューを非公開にする"
                  : "インタビューを公開する"}
            </Button>
            <Button asChild variant="outline">
              <Link href={`/election/${selectedSetting.slug}/interview/edit`}>
                質問・インタビュー内容を編集 →
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/election/${selectedSetting.slug}/reports`}>
                「みんなの生の声」・回答レポート管理 →
              </Link>
            </Button>
          </div>
        </section>
      )}

      {/* 候補者一覧 */}
      {selectedSetting && (
        <section className="rounded-xl border bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold">
                候補者一覧（{candidates.length}名 / 五十音順）
              </h2>
              <p className="text-xs text-muted-foreground">
                公開URL: /elections/{selectedSetting.slug}
              </p>
            </div>
            <Button
              type="button"
              onClick={() => {
                setActiveTab("basic");
                setAiSourceText("");
                setEditingCandidate(
                  toCandidateForm(selectedSetting.id, selectedSetting.slug)
                );
              }}
            >
              <Plus className="size-4" />
              候補者を追加
            </Button>
          </div>

          {candidates.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">
              候補者がまだ登録されていません。
            </p>
          ) : (
            <div className="divide-y rounded-lg border">
              {candidates.map((c) => {
                const badge = getElectionResultBadgeLabel(c.election_result);
                const votes = formatVoteCountJa(c.vote_count);
                return (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-base">{c.name}</span>
                        {c.kana && (
                          <span className="text-xs text-muted-foreground">
                            （{c.kana}）
                          </span>
                        )}
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs">
                          {c.status}
                        </span>
                        {c.district && (
                          <span className="rounded-full bg-blue-50 text-blue-700 px-2 py-0.5 text-xs">
                            {c.district}
                          </span>
                        )}
                        {badge && (
                          <span className="rounded-full bg-emerald-600 text-white px-2.5 py-0.5 text-xs font-bold">
                            {badge}
                          </span>
                        )}
                        {votes && (
                          <span className="text-xs font-semibold text-gray-700">
                            {votes}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {c.party_support || "無所属・確認中"} /{" "}
                        {ELECTION_SOURCE_CATEGORY_LABELS[c.source_category]} /
                        回答: {c.contact_status}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant={c.is_published ? "outline" : "secondary"}
                        onClick={() => handleTogglePublished(c)}
                      >
                        {c.is_published ? (
                          <>
                            <Eye className="size-3.5" />
                            公開中
                          </>
                        ) : (
                          <>
                            <EyeOff className="size-3.5" />
                            非公開
                          </>
                        )}
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setActiveTab("basic");
                          setAiSourceText("");
                          setEditingCandidate(
                            toCandidateForm(
                              selectedSetting.id,
                              selectedSetting.slug,
                              c
                            )
                          );
                        }}
                      >
                        <Pencil className="size-3.5" />
                        編集
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteCandidate(c)}
                      >
                        <Trash2 className="size-4 text-destructive" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* 候補者編集モーダル（4タブ構成） */}
      {editingCandidate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="text-lg font-bold">
                {editingCandidate.id ? "候補者情報の編集" : "新規候補者の追加"}
              </h3>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEditingCandidate(null)}
              >
                閉じる
              </Button>
            </div>

            {/* 4タブ切り替え */}
            <div className="flex flex-wrap gap-2 border-b pb-3">
              {(
                [
                  ["basic", "1. 基本情報"],
                  ["social", "2. SNS・公式リンク"],
                  ["ai", "3. AI要約・公報"],
                  ["direct", "4. 本人回答"],
                ] as const
              ).map(([tabKey, tabLabel]) => (
                <Button
                  key={tabKey}
                  type="button"
                  size="sm"
                  variant={activeTab === tabKey ? "default" : "outline"}
                  onClick={() => setActiveTab(tabKey)}
                >
                  {tabLabel}
                </Button>
              ))}
            </div>

            <form onSubmit={handleSaveCandidate} className="space-y-5 text-sm">
              {activeTab === "basic" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="cand-name"
                        className="block font-medium mb-1"
                      >
                        氏名 *
                      </label>
                      <input
                        id="cand-name"
                        type="text"
                        required
                        value={editingCandidate.name}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            name: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cand-kana"
                        className="block font-medium mb-1"
                      >
                        ふりがな（五十音順ソート用）
                      </label>
                      <input
                        id="cand-kana"
                        type="text"
                        value={editingCandidate.kana}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            kana: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="cand-status"
                        className="block font-medium mb-1"
                      >
                        区分
                      </label>
                      <select
                        id="cand-status"
                        value={editingCandidate.status}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            status: e.target
                              .value as CandidateFormState["status"],
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2 bg-white"
                      >
                        {ELECTION_CANDIDATE_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="cand-age"
                        className="block font-medium mb-1"
                      >
                        年齢（任意）
                      </label>
                      <input
                        id="cand-age"
                        type="number"
                        min={18}
                        max={120}
                        value={editingCandidate.age}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            age: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cand-district"
                        className="block font-medium mb-1"
                      >
                        選挙区（単一選挙区時は空欄）
                      </label>
                      <input
                        id="cand-district"
                        type="text"
                        value={editingCandidate.district}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            district: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="cand-party"
                        className="block font-medium mb-1"
                      >
                        推薦・支持政党
                      </label>
                      <input
                        id="cand-party"
                        type="text"
                        value={editingCandidate.party_support}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            party_support: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cand-result"
                        className="block font-medium mb-1"
                      >
                        開票結果
                      </label>
                      <select
                        id="cand-result"
                        value={editingCandidate.election_result}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            election_result: e.target
                              .value as CandidateFormState["election_result"],
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2 bg-white"
                      >
                        {ELECTION_RESULTS.map((resKey) => (
                          <option key={resKey} value={resKey}>
                            {ELECTION_RESULT_LABELS[resKey]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="cand-votes"
                        className="block font-medium mb-1"
                      >
                        得票数（任意・整数）
                      </label>
                      <input
                        id="cand-votes"
                        type="number"
                        min={0}
                        placeholder="空欄可"
                        value={editingCandidate.vote_count}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            vote_count: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="cand-profile"
                      className="block font-medium mb-1"
                    >
                      経歴
                    </label>
                    <textarea
                      id="cand-profile"
                      rows={3}
                      value={editingCandidate.profile_summary}
                      onChange={(e) =>
                        setEditingCandidate({
                          ...editingCandidate,
                          profile_summary: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cand-tags"
                      className="block font-medium mb-1"
                    >
                      政策タグ（カンマ区切り）
                    </label>
                    <input
                      id="cand-tags"
                      type="text"
                      placeholder="子育て支援, 防災強化"
                      value={editingCandidate.policy_tags_text}
                      onChange={(e) =>
                        setEditingCandidate({
                          ...editingCandidate,
                          policy_tags_text: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </div>

                  <div className="space-y-2">
                    <label htmlFor="cand-avatar" className="block font-medium">
                      似顔絵画像 URL / アップロード
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        id="cand-avatar"
                        type="url"
                        placeholder="https://..."
                        value={editingCandidate.avatar_url}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            avatar_url: e.target.value,
                          })
                        }
                        className="flex-1 min-w-48 rounded-lg border px-3 py-2"
                      />
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium hover:bg-gray-50">
                        <Upload className="size-3.5" />
                        <span>
                          {isUploadingAvatar
                            ? "アップロード中..."
                            : "画像を選択"}
                        </span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          disabled={isUploadingAvatar}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) handleAvatarUpload(file);
                          }}
                        />
                      </label>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingCandidate.is_published}
                      onChange={(e) =>
                        setEditingCandidate({
                          ...editingCandidate,
                          is_published: e.target.checked,
                        })
                      }
                    />
                    <span>公開ページに表示する</span>
                  </label>
                </div>
              )}

              {activeTab === "social" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      公式HP・SNSリンク（9種別対応）を追加・削除できます。
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setEditingCandidate({
                          ...editingCandidate,
                          social_links: [
                            ...editingCandidate.social_links,
                            { type: "official", url: "" },
                          ],
                        })
                      }
                    >
                      <Plus className="size-3.5" />
                      リンクを追加
                    </Button>
                  </div>
                  <div className="space-y-2">
                    {editingCandidate.social_links.map((link, idx) => (
                      <div
                        // biome-ignore lint/suspicious/noArrayIndexKey: 編集中の動的リスト行
                        key={`social-${idx}`}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <select
                          value={link.type}
                          onChange={(e) => {
                            const next = [...editingCandidate.social_links];
                            next[idx] = {
                              ...link,
                              type: e.target.value as ElectionSocialType,
                            };
                            setEditingCandidate({
                              ...editingCandidate,
                              social_links: next,
                            });
                          }}
                          className="w-40 rounded-lg border px-2 py-1.5 bg-white"
                        >
                          {ELECTION_SOCIAL_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {ELECTION_SOCIAL_LABELS[t]}
                            </option>
                          ))}
                        </select>
                        <input
                          type="url"
                          placeholder="https://..."
                          value={link.url}
                          onChange={(e) => {
                            const next = [...editingCandidate.social_links];
                            next[idx] = { ...link, url: e.target.value };
                            setEditingCandidate({
                              ...editingCandidate,
                              social_links: next,
                            });
                          }}
                          className="flex-1 min-w-48 rounded-lg border px-3 py-1.5"
                        />
                        <input
                          type="text"
                          placeholder="表示ラベル（任意）"
                          value={link.label ?? ""}
                          onChange={(e) => {
                            const next = [...editingCandidate.social_links];
                            next[idx] = { ...link, label: e.target.value };
                            setEditingCandidate({
                              ...editingCandidate,
                              social_links: next,
                            });
                          }}
                          className="w-36 rounded-lg border px-3 py-1.5"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setEditingCandidate({
                              ...editingCandidate,
                              social_links:
                                editingCandidate.social_links.filter(
                                  (_, i) => i !== idx
                                ),
                            })
                          }
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "ai" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label
                        htmlFor="cand-source-cat"
                        className="block font-medium mb-1"
                      >
                        情報源区分
                      </label>
                      <select
                        id="cand-source-cat"
                        value={editingCandidate.source_category}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            source_category: e.target
                              .value as CandidateFormState["source_category"],
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2 bg-white"
                      >
                        {ELECTION_SOURCE_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {ELECTION_SOURCE_CATEGORY_LABELS[cat]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="cand-gazette-url"
                        className="block font-medium mb-1"
                      >
                        選挙公報 PDF URL
                      </label>
                      <input
                        id="cand-gazette-url"
                        type="url"
                        placeholder="https://..."
                        value={editingCandidate.gazette_url}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            gazette_url: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="cand-gazette-date"
                        className="block font-medium mb-1"
                      >
                        公報確認日
                      </label>
                      <input
                        id="cand-gazette-date"
                        type="date"
                        value={editingCandidate.gazette_published_at}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            gazette_published_at: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                  </div>

                  {/* AI下書き生成 */}
                  <div className="rounded-lg border bg-gray-50 p-4 space-y-2">
                    <label htmlFor="cand-ai-source" className="block font-bold">
                      AI下書き生成（記事・選挙公報テキストを貼り付け）
                    </label>
                    <textarea
                      id="cand-ai-source"
                      rows={4}
                      placeholder="報道記事や選挙公報のテキストを貼り付けて「AI下書きを生成」を押すと、要旨・争点別方針・政策タグを下書き生成します。"
                      value={aiSourceText}
                      onChange={(e) => setAiSourceText(e.target.value)}
                      className="w-full rounded-lg border bg-white px-3 py-2"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      disabled={
                        isGeneratingAi || aiSourceText.trim().length < 10
                      }
                      onClick={handleGenerateAiDraft}
                    >
                      <Sparkles className="size-4" />
                      {isGeneratingAi ? "生成中..." : "AI下書きを生成"}
                    </Button>
                  </div>

                  <div>
                    <label
                      htmlFor="cand-press-summary"
                      className="block font-medium mb-1"
                    >
                      主張・方針の要旨
                    </label>
                    <textarea
                      id="cand-press-summary"
                      rows={3}
                      value={editingCandidate.press_summary}
                      onChange={(e) =>
                        setEditingCandidate({
                          ...editingCandidate,
                          press_summary: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold">争点別の方針</h4>
                    {effectiveIssues.map((issue) => (
                      <div key={issue.key}>
                        <label
                          htmlFor={`cand-issue-${issue.key}`}
                          className="block font-medium mb-1"
                        >
                          {issue.label}
                        </label>
                        <textarea
                          id={`cand-issue-${issue.key}`}
                          rows={2}
                          value={
                            editingCandidate.issue_answers[issue.key] ?? ""
                          }
                          onChange={(e) =>
                            setEditingCandidate({
                              ...editingCandidate,
                              issue_answers: {
                                ...editingCandidate.issue_answers,
                                [issue.key]: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border px-3 py-2"
                        />
                      </div>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold">出典リンク</h4>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          setEditingCandidate({
                            ...editingCandidate,
                            press_sources: [
                              ...editingCandidate.press_sources,
                              { title: "", url: "", date: "" },
                            ],
                          })
                        }
                      >
                        <Plus className="size-3.5" />
                        出典を追加
                      </Button>
                    </div>
                    {editingCandidate.press_sources.map((src, idx) => (
                      <div
                        // biome-ignore lint/suspicious/noArrayIndexKey: 編集中の動的リスト行
                        key={`src-${idx}`}
                        className="flex flex-wrap items-center gap-2"
                      >
                        <input
                          type="text"
                          placeholder="タイトル"
                          value={src.title}
                          onChange={(e) => {
                            const next = [...editingCandidate.press_sources];
                            next[idx] = { ...src, title: e.target.value };
                            setEditingCandidate({
                              ...editingCandidate,
                              press_sources: next,
                            });
                          }}
                          className="w-44 rounded-lg border px-3 py-1.5"
                        />
                        <input
                          type="url"
                          placeholder="https://..."
                          value={src.url}
                          onChange={(e) => {
                            const next = [...editingCandidate.press_sources];
                            next[idx] = { ...src, url: e.target.value };
                            setEditingCandidate({
                              ...editingCandidate,
                              press_sources: next,
                            });
                          }}
                          className="flex-1 min-w-48 rounded-lg border px-3 py-1.5"
                        />
                        <input
                          type="text"
                          placeholder="日付（任意）"
                          value={src.date ?? ""}
                          onChange={(e) => {
                            const next = [...editingCandidate.press_sources];
                            next[idx] = { ...src, date: e.target.value };
                            setEditingCandidate({
                              ...editingCandidate,
                              press_sources: next,
                            });
                          }}
                          className="w-32 rounded-lg border px-3 py-1.5"
                        />
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setEditingCandidate({
                              ...editingCandidate,
                              press_sources:
                                editingCandidate.press_sources.filter(
                                  (_, i) => i !== idx
                                ),
                            })
                          }
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {activeTab === "direct" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="cand-contact-status"
                        className="block font-medium mb-1"
                      >
                        回答ステータス
                      </label>
                      <select
                        id="cand-contact-status"
                        value={editingCandidate.contact_status}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            contact_status: e.target
                              .value as CandidateFormState["contact_status"],
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2 bg-white"
                      >
                        {ELECTION_CONTACT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor="cand-answered-at"
                        className="block font-medium mb-1"
                      >
                        回答日
                      </label>
                      <input
                        id="cand-answered-at"
                        type="date"
                        value={editingCandidate.answered_at}
                        onChange={(e) =>
                          setEditingCandidate({
                            ...editingCandidate,
                            answered_at: e.target.value,
                          })
                        }
                        className="w-full rounded-lg border px-3 py-2"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="cand-direct-headline"
                      className="block font-medium mb-1"
                    >
                      注目政策・キャッチコピー
                    </label>
                    <input
                      id="cand-direct-headline"
                      type="text"
                      value={editingCandidate.direct_headline}
                      onChange={(e) =>
                        setEditingCandidate({
                          ...editingCandidate,
                          direct_headline: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border px-3 py-2"
                    />
                  </div>

                  <div className="space-y-3">
                    <h4 className="font-bold">共通質問への回答原文</h4>
                    {ELECTION_DIRECT_QUESTIONS.map((q) => (
                      <div key={q.key}>
                        <label
                          htmlFor={`cand-direct-${q.key}`}
                          className="block font-medium mb-1"
                        >
                          {q.label}
                        </label>
                        <textarea
                          id={`cand-direct-${q.key}`}
                          rows={3}
                          value={editingCandidate.direct_answers[q.key] ?? ""}
                          onChange={(e) =>
                            setEditingCandidate({
                              ...editingCandidate,
                              direct_answers: {
                                ...editingCandidate.direct_answers,
                                [q.key]: e.target.value,
                              },
                            })
                          }
                          className="w-full rounded-lg border px-3 py-2"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 border-t pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingCandidate(null)}
                >
                  キャンセル
                </Button>
                <Button type="submit" disabled={isSavingCandidate}>
                  {isSavingCandidate ? "保存中..." : "候補者を保存"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
