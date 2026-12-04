import { siteConfig } from "@/config/site.config";

export interface HeaderNavLink {
  href: string;
  label: string;
}

export interface HeaderNavVisibility {
  showGeneralQuestions?: boolean;
  showTopics?: boolean;
  showCommittees?: boolean;
  showPoliticians?: boolean;
  plenaryOnly?: boolean;
}

const DEFAULT_VISIBILITY: Required<HeaderNavVisibility> = {
  showGeneralQuestions: true,
  showTopics: true,
  showCommittees: true,
  showPoliticians: true,
  plenaryOnly: false,
};

/**
 * ヘッダーのハンバーガーメニューに表示する目次リンクを組み立てる。
 * 管理画面で非公開（該当データなし）の項目はトップページと同様に除外する。
 */
export function buildHeaderNavLinks(
  visibility: HeaderNavVisibility = {},
  mayorLabel: string = siteConfig.mayorLabel
): HeaderNavLink[] {
  const resolved = { ...DEFAULT_VISIBILITY, ...visibility };
  const links: HeaderNavLink[] = [{ href: "/", label: "トップページ" }];

  if (resolved.showGeneralQuestions) {
    links.push({ href: "/general-questions", label: "一般質問" });
  }
  if (resolved.showTopics) {
    links.push({ href: "/topics", label: "トピックス" });
  }
  if (resolved.showCommittees) {
    links.push({
      href: "/committees",
      label: resolved.plenaryOnly ? "定例会・臨時会" : "本会議・委員会",
    });
  }
  if (resolved.showPoliticians) {
    links.push({ href: "/politicians", label: `${mayorLabel}・議員紹介` });
  }

  return links;
}
