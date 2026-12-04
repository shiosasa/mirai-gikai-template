import { describe, expect, it } from "vitest";
import {
  INTERVIEW_TONE_PRESETS,
  buildChatWelcomeMessage,
  buildFriendlyToneInstruction,
  buildGreetingInstruction,
  buildLightDialectInstruction,
  buildNicknameDialogText,
  buildPersonaLabel,
  buildSpeakingStyle,
  localizeTone,
  resolveInterviewTone,
  resolveTalkButtonLabel,
} from "./interview-tone";

const oita = INTERVIEW_TONE_PRESETS.oita;
const standard = INTERVIEW_TONE_PRESETS.standard;

describe("resolveInterviewTone", () => {
  it("未指定・未知の値は既定（大分弁）プリセットになる", () => {
    expect(resolveInterviewTone(undefined)).toBe(oita);
    expect(resolveInterviewTone("unknown")).toBe(oita);
    expect(resolveInterviewTone("constructor")).toBe(oita);
  });

  it("standard を指定すると標準語プリセットになる", () => {
    expect(resolveInterviewTone("standard")).toBe(standard);
  });

  it("oita を指定すると大分弁プリセットになる", () => {
    expect(resolveInterviewTone("oita")).toBe(oita);
  });
});

describe("プロンプト文言の組み立て", () => {
  it("大分弁では方言名・語尾の例を含める", () => {
    expect(buildPersonaLabel(oita)).toBe("大分弁の聞き役AI");
    expect(buildSpeakingStyle(oita)).toBe(
      "自然で温かみのある九州・大分弁（「〜しよん？」「〜な」「〜え」「〜けん」「〜っち」「〜やな」「なるほどな！」など）を使用してください。"
    );
    expect(buildFriendlyToneInstruction(oita)).toBe(
      "親しみやすい大分弁の口調で話してください"
    );
    expect(buildLightDialectInstruction(oita)).toBe(
      "自然な大分弁を控えめに交えてください。"
    );
  });

  it("標準語では方言への言及を含めない", () => {
    expect(buildPersonaLabel(standard)).toBe("聞き役AI");
    expect(buildSpeakingStyle(standard)).not.toContain("弁");
    expect(buildFriendlyToneInstruction(standard)).toBe(
      "親しみやすい口調で話してください"
    );
    expect(buildLightDialectInstruction(standard)).toBe("");
  });

  it("挨拶の指示に議案名が入る", () => {
    const text = buildGreetingInstruction(oita, "学校給食条例");
    expect(text).toContain("温かく大分弁で");
    expect(text).toContain("『学校給食条例』について");
    expect(buildGreetingInstruction(standard, "学校給食条例")).not.toContain(
      "弁"
    );
  });
});

describe("画面文言の組み立て", () => {
  it("匿名ニックネームを説明文に埋め込む", () => {
    const localize = (tone: typeof oita) =>
      localizeTone(tone, {
        resident: "大分市民",
        councilName: "大分市議会",
        cityName: "大分市",
      });
    expect(buildNicknameDialogText(localize(oita))).toContain("「大分市民さん」");
    expect(buildNicknameDialogText(localize(standard))).toContain(
      "「大分市民さん」"
    );
  });

  it("議案名が無い場合は「この取り組み」になる", () => {
    expect(buildChatWelcomeMessage(standard, null)).toContain("この取り組み");
    expect(buildChatWelcomeMessage(standard, "条例")).toContain("「条例」");
  });

  it("ボタン等の画面文言は口調ごとに用意され、標準語に方言が混ざらない", () => {
    const dialectWords = /みらん|ちょる|けん|っち|しよん/;
    for (const key of [
      "talkButtonLabel",
      "talkButtonNoInterviewLabel",
      "talkBadgeLabel",
      "chatGeneratingLabel",
    ] as const) {
      expect(oita[key]).toBeTruthy();
      expect(standard[key]).toBeTruthy();
      expect(standard[key]).not.toMatch(dialectWords);
    }
    expect(oita.talkButtonLabel).toContain("話してみらん");
    expect(oita.talkButtonNoInterviewLabel).toBe("これどう思う？");
    expect(standard.talkButtonNoInterviewLabel).toBe("これをどう思いますか？");
  });

  it("resolveTalkButtonLabel はインタビュー有無と口調に応じて文言を切り替える", () => {
    expect(resolveTalkButtonLabel(true, oita)).toBe(oita.talkButtonLabel);
    expect(resolveTalkButtonLabel(false, oita)).toBe(
      oita.talkButtonNoInterviewLabel
    );
    expect(resolveTalkButtonLabel(true, standard)).toBe(
      standard.talkButtonLabel
    );
    expect(resolveTalkButtonLabel(false, standard)).toBe(
      standard.talkButtonNoInterviewLabel
    );
  });

  it("「市民の声」の見出しは自治体の種類に合わせて置換される", () => {
    const localized = localizeTone(standard, {
      resident: "○○町民",
      residentShort: "町民",
      councilName: "○○町議会",
      cityName: "○○町",
    });
    expect(localized.citizenVoiceHeading).toBe("町民の声");
  });
});
