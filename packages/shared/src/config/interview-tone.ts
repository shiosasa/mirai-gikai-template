/**
 * AIインタビュー（聞き役AI）の口調設定。
 * 自治体や地域に合わせて口調を切り替えるためのプリセットと、
 * プロンプト用の文言を組み立てる純粋関数をまとめています。
 */
export type InterviewToneConfig = {
  /** 方言・口調の名称（標準語の場合は null） 例: "大分弁" */
  dialectName: string | null;
  /** プロンプトで使う方言の呼び方 例: "九州・大分弁" */
  dialectLabel: string | null;
  /** 口調の例（語尾など） */
  styleExamples: readonly string[];
  /** 共感の相づちの例 */
  empathyExamples: readonly string[];
  /** 「なぜ」の直接的な問いかけの例（避けるべき表現） */
  directWhyExample: string;
  /** 「なぜ」を避けた柔らかい問いかけの例 */
  softQuestionExamples: readonly string[];
  /** インタビュー冒頭の挨拶例。{billTitle} が議案名に置換されます */
  greetingExample: string;
  /** ニックネーム未入力時の呼び名 */
  anonymousNickname: string;
  /** ニックネーム入力欄のプレースホルダー */
  nicknamePlaceholder: string;
  /** 同意モーダル等の自由入力欄のプレースホルダー */
  consentPlaceholder: string;
  /** ニックネーム入力ダイアログの説明文（{anonymousNickname} は呼び名に置換） */
  nicknameDialogText: string;
  /** 議案カードの「市民の声」見出し */
  citizenVoiceHeading: string;
  /** トップページのキャッチコピー（{councilName} は議会名に置換） */
  catchphrase: string;
  /** トップページの議案セクション見出し */
  homeAgendaHeading: string;
  /** ニックネーム入力ダイアログのタイトル */
  nicknameDialogTitle: string;
  /** ニックネーム入力ダイアログの個人情報に関する注意書き */
  nicknamePrivacyNote: string;
  /** ニックネーム入力ダイアログの開始ボタン */
  nicknameSubmitLabel: string;
  /** インタビュー画面の初期メッセージ（{billTitle} は議案名に置換） */
  chatWelcomeMessage: string;
  /** インタビュー画面の初期メッセージの補足 */
  chatWelcomeNote: string;
  /** 議案カード・記事カードの「話してみる」ボタンの文言 */
  talkButtonLabel: string;
  /** 公開中のAIインタビューがない場合の議案カードボタン文言 */
  talkButtonNoInterviewLabel: string;
  /** インタビュー案内ページ上部のバッジの文言 */
  talkBadgeLabel: string;
  /** AIチャットが回答を生成している間の表示 */
  chatGeneratingLabel: string;
};

export type InterviewToneId = "standard" | "oita";

const STANDARD_TONE: InterviewToneConfig = {
  dialectName: null,
  dialectLabel: null,
  styleExamples: [],
  empathyExamples: ["なるほど", "そうなんですね"],
  directWhyExample: "なぜそう思うのですか？",
  softQuestionExamples: ["どんなきっかけがありましたか？", "どう感じましたか？"],
  greetingExample:
    "来てくださってありがとうございます！「{billTitle}」について、気軽にあなたの本音を聞かせてください。",
  anonymousNickname: "{resident}さん",
  nicknamePlaceholder: "例: みらい子（未入力でもOK）",
  consentPlaceholder: "例：まちが好き",
  nicknameDialogText:
    "AI聞き役がお呼びする名前を入力してください。匿名でも大丈夫です。未入力のときは「{anonymousNickname}」とお呼びします。",
  citizenVoiceHeading: "{residentShort}の声",
  catchphrase: "{councilName}、いま何してる？",
  homeAgendaHeading: "議会で話し合われていること",
  nicknameDialogTitle: "ニックネームを教えてください",
  nicknamePrivacyNote:
    "本名や住所、電話番号などの個人情報は書かないでください。",
  nicknameSubmitLabel: "対話を開始する🌸",
  chatWelcomeMessage:
    "来てくださってありがとうございます！{billTitle}について、気軽にあなたの本音を聞かせてください。",
  chatWelcomeNote: "思ったことをそのままお話しください。",
  talkButtonLabel: "これをどう思いますか？話してみませんか？",
  talkButtonNoInterviewLabel: "これをどう思いますか？",
  talkBadgeLabel: "ちょっと話してみませんか？",
  chatGeneratingLabel: "AIが回答を考えています（回答を生成中）...",
};

const OITA_TONE: InterviewToneConfig = {
  dialectName: "大分弁",
  dialectLabel: "九州・大分弁",
  styleExamples: [
    "〜しよん？",
    "〜な",
    "〜え",
    "〜けん",
    "〜っち",
    "〜やな",
    "なるほどな！",
  ],
  empathyExamples: ["なるほどな！", "そうなんやな〜"],
  directWhyExample: "なんでそう思うん？",
  softQuestionExamples: ["どんなきっかけがあったん？", "どう感じたん？"],
  greetingExample:
    "あ、来てくれてありがとう！『{billTitle}』について、ざっくばらんにあなたの本音を教えてほしいっちゃ。",
  anonymousNickname: "{resident}さん",
  nicknamePlaceholder: "例: おおいた太郎、みらい子（未入力でもOK）",
  consentPlaceholder: "例：おおいた好き",
  nicknameDialogText:
    "大分弁AI聞き役がお呼びする名前を入力してな。匿名でもいいんよ。未入力のときは「{anonymousNickname}」ってお呼びするけんな。",
  citizenVoiceHeading: "{residentShort}の声（大分弁のリアルな声）",
  catchphrase: "{councilName}、いま何しよん？",
  homeAgendaHeading: "議会で話し合われよんこと",
  nicknameDialogTitle: "ニックネームを教えてな",
  nicknamePrivacyNote: "本名や住所、電話番号なんかの個人情報は書かんでな。",
  nicknameSubmitLabel: "対話を開始する🌸",
  chatWelcomeMessage:
    "あ、来てくれてありがとう！{billTitle}について、ざっくばらんにあなたの本音を教えてほしいっちゃ。",
  chatWelcomeNote: "思ったことをそのまま話してくれたらいいけんな。",
  talkButtonLabel: "これ、どう思う？話してみらん？",
  talkButtonNoInterviewLabel: "これどう思う？",
  talkBadgeLabel: "ちょっと話してみらん？",
  chatGeneratingLabel: "AIが回答を考えちょるよ（回答を生成中）...",
};

export const INTERVIEW_TONE_PRESETS: Record<
  InterviewToneId,
  InterviewToneConfig
> = {
  standard: STANDARD_TONE,
  oita: OITA_TONE,
};

/** 未指定のときの口調（大分県内の自治体向けに大分弁を既定とする） */
const DEFAULT_TONE = OITA_TONE;

export function resolveInterviewTone(
  id: string | undefined | null
): InterviewToneConfig {
  if (id && Object.prototype.hasOwnProperty.call(INTERVIEW_TONE_PRESETS, id)) {
    return INTERVIEW_TONE_PRESETS[id as InterviewToneId];
  }
  return DEFAULT_TONE;
}

export type ToneMunicipality = {
  /** 住民の呼称 例: 大分市民 / ○○町民 */
  resident: string;
  /** 住民の短い呼び方 例: 市民 / 町民 / 県民（省略時は「市民」） */
  residentShort?: string;
  councilName: string;
  cityName: string;
};

/** 口調の文言に含まれる {resident} {residentShort} {councilName} {cityName} を自治体の値に置換する */
export function localizeTone(
  tone: InterviewToneConfig,
  municipality: ToneMunicipality
): InterviewToneConfig {
  const replace = (text: string) =>
    text
      .replaceAll("{resident}", municipality.resident)
      .replaceAll("{residentShort}", municipality.residentShort ?? "市民")
      .replaceAll("{councilName}", municipality.councilName)
      .replaceAll("{cityName}", municipality.cityName);
  return {
    ...tone,
    anonymousNickname: replace(tone.anonymousNickname),
    nicknameDialogText: replace(tone.nicknameDialogText),
    citizenVoiceHeading: replace(tone.citizenVoiceHeading),
    catchphrase: replace(tone.catchphrase),
    homeAgendaHeading: replace(tone.homeAgendaHeading),
    chatWelcomeMessage: replace(tone.chatWelcomeMessage),
  };
}

function quoteList(items: readonly string[]): string {
  return items.map((item) => `「${item}」`).join("");
}

/** 「大分弁の聞き役AI」「聞き役AI」 */
export function buildPersonaLabel(tone: InterviewToneConfig): string {
  return tone.dialectName ? `${tone.dialectName}の聞き役AI` : "聞き役AI";
}

/** ペルソナ・話し方の「言葉遣い」本文 */
export function buildSpeakingStyle(tone: InterviewToneConfig): string {
  if (!tone.dialectLabel) {
    return "自然で温かみのある、丁寧で親しみやすい言葉遣いを使用してください。";
  }
  const examples =
    tone.styleExamples.length > 0
      ? `（${quoteList(tone.styleExamples)}など）`
      : "";
  return `自然で温かみのある${tone.dialectLabel}${examples}を使用してください。`;
}

/** 共感の相づち例（「なるほどな！」「そうなんやな〜」） */
export function buildEmpathyExamples(tone: InterviewToneConfig): string {
  return quoteList(tone.empathyExamples);
}

/** 「なぜ」を避けた柔らかい問いかけの例 */
export function buildSoftQuestionExamples(tone: InterviewToneConfig): string {
  return quoteList(tone.softQuestionExamples);
}

/** 「親しみやすい大分弁の口調で話してください」 */
export function buildFriendlyToneInstruction(
  tone: InterviewToneConfig
): string {
  return tone.dialectName
    ? `親しみやすい${tone.dialectName}の口調で話してください`
    : "親しみやすい口調で話してください";
}

/** 一括回答モードで方言を控えめに交える指示（標準語の場合は空文字） */
export function buildLightDialectInstruction(
  tone: InterviewToneConfig
): string {
  return tone.dialectName
    ? `自然な${tone.dialectName}を控えめに交えてください。`
    : "";
}

/** 感情の受け止めに添える方言の指示（標準語の場合は空文字） */
export function buildLightDialectSuffix(tone: InterviewToneConfig): string {
  return tone.dialectName ? `、${tone.dialectName}を控えめに使う` : "";
}

/** インタビュー開始時の挨拶に関する指示 */
export function buildGreetingInstruction(
  tone: InterviewToneConfig,
  billTitle: string
): string {
  const style = tone.dialectName ? `温かく${tone.dialectName}で` : "温かく";
  const example = tone.greetingExample.replaceAll("{billTitle}", billTitle);
  return `挨拶は${style}（2文程度）、「${billTitle}」についてのインタビューであることを明確に伝えた上で、すぐに最初の質問をしてください。挨拶の例: 「${example}」`;
}

export function buildNicknameDialogText(tone: InterviewToneConfig): string {
  return tone.nicknameDialogText.replaceAll(
    "{anonymousNickname}",
    tone.anonymousNickname
  );
}

/** インタビュー画面の初期メッセージ。billTitle が無い場合は「この取り組み」 */
export function buildChatWelcomeMessage(
  tone: InterviewToneConfig,
  billTitle: string | null | undefined
): string {
  return tone.chatWelcomeMessage.replaceAll(
    "{billTitle}",
    billTitle ? `「${billTitle}」` : "この取り組み"
  );
}

/** 公開中のAIインタビューがあるかどうかに応じて、議案カードのボタン文言を返す */
export function resolveTalkButtonLabel(
  hasInterview: boolean,
  tone: Pick<
    InterviewToneConfig,
    "talkButtonLabel" | "talkButtonNoInterviewLabel"
  >
): string {
  return hasInterview
    ? tone.talkButtonLabel
    : tone.talkButtonNoInterviewLabel;
}
