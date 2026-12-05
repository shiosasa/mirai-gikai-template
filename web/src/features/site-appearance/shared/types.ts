export type SiteAppearance = {
  /** 画面に出るサイトの名前「サイト名＠自治体名」（ヘッダー・タブ・フッターなど） */
  siteTitle: string;
  /** サイト名（ブランド名）。「＠自治体名」を含まない */
  brandName: string;
  /** シンボル画像のURL（サイト内パスまたはhttps） */
  symbolUrl: string;
  /** サイト全体の基準色（#RRGGBB） */
  brandColor: string;
  /** ブラウザのタブのアイコンのURL */
  iconUrl: string;
  /** SNS共有用の画像のURL */
  ogpImageUrl: string;
  /** 各ページ見出しの背景画像のURL */
  pageHeaderImageUrl: string;
  /** 運営者名 */
  operatorName: string;
  /** 運営者への連絡先URL（空ならリンクなし） */
  operatorContactUrl: string;
  /** 議会の公式サイトのURL（空ならリンクなし） */
  councilBaseUrl: string;
  /** 議会の議案・議決結果ページのURL（空ならリンクなし） */
  councilBillsUrl: string;
  /** ソースコード（GitHub）のURL（空ならリンクなし） */
  sourceCodeUrl: string;
};
