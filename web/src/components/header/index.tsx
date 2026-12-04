import {
  homepageDefaults,
  isPlenaryOnlyMinutes,
  isPoliticiansVisible,
} from "@mirai-gikai/shared/homepage/content";
import { getDifficultyLevel } from "@/features/bill-difficulty/server/loaders/get-difficulty-level";
import { getPublishedArticles } from "@/features/bills/server/loaders/get-articles";
import { hasPublishedMeetings } from "@/features/committee-minutes/server/loaders/has-published-meetings";
import { getLatestSessionWithQuestions } from "@/features/general-questions/server/loaders/get-latest-session-with-questions";
import { getHomepageContent } from "@/features/homepage/server/repositories/homepage-repository";
import { HeaderClient } from "./header-client";
import { buildHeaderNavLinks } from "./nav-links";

export async function Header() {
  const [difficultyLevel, content, articles, latestQuestionsSlug, hasMeetings] =
    await Promise.all([
      getDifficultyLevel(),
      getHomepageContent().catch(() => homepageDefaults),
      getPublishedArticles().catch(() => []),
      getLatestSessionWithQuestions().catch(() => null),
      hasPublishedMeetings().catch(() => true),
    ]);

  const navLinks = buildHeaderNavLinks({
    showGeneralQuestions: Boolean(latestQuestionsSlug),
    showTopics: articles.length > 0,
    showCommittees:
      hasMeetings || content.committeesUrl !== homepageDefaults.committeesUrl,
    showPoliticians: isPoliticiansVisible(content),
    plenaryOnly: isPlenaryOnlyMinutes(content),
  });

  return <HeaderClient difficultyLevel={difficultyLevel} navLinks={navLinks} />;
}
