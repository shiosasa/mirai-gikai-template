import { ELECTION_SOURCE_CATEGORY_LABELS } from "@mirai-gikai/shared/elections/election-constants";
import { resolveEffectiveIssueFields } from "@mirai-gikai/shared/elections/election-utils";
import { generateText, Output } from "ai";
import { z } from "zod";
import { siteConfig } from "@/config/site.config";
import { requireAdmin } from "@/features/auth/server/lib/auth-server";
import { electionSummarizeRequestSchema } from "@/features/elections/shared/schemas";
import { AI_MODELS } from "@/lib/ai/models";

const draftSchema = z.object({
  profile_summary: z.string(),
  press_summary: z.string(),
  policy_tags: z.array(z.string()).max(6),
  issue_answers: z.array(
    z.object({
      key: z.string(),
      answer: z.string(),
    })
  ),
});

export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return new Response("Unauthorized", { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: "リクエスト形式が正しくありません" },
      { status: 400 }
    );
  }

  const parsed = electionSummarizeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues.map((i) => i.message).join("、") },
      { status: 400 }
    );
  }

  const { candidateName, sourceCategory, sourceText, issueFields } =
    parsed.data;
  const effectiveIssues = resolveEffectiveIssueFields(issueFields);
  const sourceLabel = ELECTION_SOURCE_CATEGORY_LABELS[sourceCategory];

  try {
    const result = await generateText({
      model: AI_MODELS.gpt4_1_mini,
      output: Output.object({ schema: draftSchema }),
      system: [
        `あなたは${siteConfig.cityName}の選挙特設ページ向けに、確認可能な一次情報（選挙公報・公式発信・報道）のみを中立的かつ簡潔に整理する編集アシスタントです。`,
        "主観的評価・支持・批判・推測は禁止です。入力テキストに書かれていない事実は絶対に補わず、該当分野の記載がない場合は空文字または「未公表」と返してください。",
        "語尾は「です・ます」調または簡潔な体言止めで統一してください。",
      ].join("\n"),
      prompt: [
        `対象候補者: ${candidateName}`,
        `情報源区分: ${sourceLabel}`,
        `争点項目:\n${effectiveIssues.map((f) => `- ${f.key}: ${f.label}`).join("\n")}`,
        `--- 原文テキスト ---\n${sourceText}`,
      ].join("\n\n"),
    });

    const issueMap: Record<string, string> = {};
    for (const item of result.output.issue_answers) {
      if (item.answer.trim()) {
        issueMap[item.key] = item.answer.trim();
      }
    }

    return Response.json({
      profile_summary: result.output.profile_summary,
      press_summary: result.output.press_summary,
      policy_tags: result.output.policy_tags,
      issue_answers: issueMap,
    });
  } catch (error) {
    console.error("Election summarize draft failed:", error);
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "AI下書きの生成に失敗しました",
      },
      { status: 500 }
    );
  }
}
