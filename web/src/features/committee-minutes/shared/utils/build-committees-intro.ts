/**
 * 本会議・委員会ページの説明文。
 * 自治体によっては本会議だけ（または委員会だけ）の議事録しか入手できないため、
 * 実際にある記録に合わせて文面を切り替える。
 */
export function buildCommitteesIntro({
  councilName,
  hasPlenary,
  hasCommittees,
  plenaryOnly = false,
}: {
  councilName: string;
  hasPlenary: boolean;
  hasCommittees: boolean;
  plenaryOnly?: boolean;
}): string {
  if (plenaryOnly) {
    return `${councilName}の「定例会」「臨時会」で、議案の最終決定などがどのように話し合われたのかを、会議ごとに記録して残していきます。`;
  }
  if (hasPlenary && !hasCommittees) {
    return `${councilName}の「本会議」で、議案の最終決定などがどのように話し合われたのかを、会議ごとに記録して残していきます。`;
  }
  if (hasCommittees && !hasPlenary) {
    return `${councilName}の「委員会」で、テーマごとにどんな議題が話し合われたのかを、会議ごとに記録して残していきます。`;
  }
  return `${councilName}には、議案の最終決定を行う「本会議」と、テーマごとにくわしく議論する「委員会」があります。それぞれでどんな議題が話し合われたのかを、会議ごとに記録して残していきます。`;
}
