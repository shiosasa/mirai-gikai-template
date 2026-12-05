import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DEFAULT_PHOTO_URL } from "@/components/layouts/photo-background";
import { siteConfig } from "@/config/site.config";
import { BillPickupsView } from "./bill-pickups-view";

describe("BillPickupsView", () => {
  it("keeps the pickup heading pink with the photo background", () => {
    const html = renderToStaticMarkup(<BillPickupsView items={[]} />);
    expect(html).toContain("ピックアップ");
    expect(html).toContain("議案一覧");
    expect(html).toContain(encodeURIComponent(DEFAULT_PHOTO_URL));
    expect(html).toContain("from-brand-light to-brand-accent");
  });

  it("links back to / in list mode and /bills in detail mode by default", () => {
    const listHtml = renderToStaticMarkup(<BillPickupsView items={[]} />);
    expect(listHtml).toContain('href="/"');
    expect(listHtml).toContain("トップページへ戻る");

    const detailHtml = renderToStaticMarkup(
      <BillPickupsView items={[]} detailMode />
    );
    expect(detailHtml).toContain('href="/bills"');
    expect(detailHtml).toContain("議案一覧へ戻る");

    const customHtml = renderToStaticMarkup(
      <BillPickupsView
        items={[]}
        backHref="/committees"
        backLabel="本会議・委員会一覧へ戻る"
      />
    );
    expect(customHtml).toContain('href="/committees"');
    expect(customHtml).toContain("本会議・委員会一覧へ戻る");
  });

  it("renders topic voices and AI interview button when voices and hasInterview are present", () => {
    const html = renderToStaticMarkup(
      <BillPickupsView
        items={[
          {
            billId: "bill-1",
            title: "子育て支援条例",
            description: "支援を拡充します。",
            kind: "法案",
            updatedAt: null,
            status: "approved",
            categories: ["子育て・教育"],
            relatedTopicArticleIds: [],
            relatedTopicTitles: [],
            references: [
              {
                meetingId: 1,
                meetingTitle: "文教厚生常任委員会",
                meetingType: "委員会",
                sessionId: 10,
                date: "2026-09-10",
                billNumber: "議第1号",
                billName: "子育て支援条例",
                description: null,
              },
            ],
            hasInterview: true,
            voices: [
              {
                reportId: "voice-1",
                stance: "agree",
                roleLabel: "住民",
                municipalityConnectionLabel: "市内在住",
                summary: "とても助かる取り組みです。",
              },
            ],
          },
        ]}
      />
    );

    expect(html).toContain("みんなの生の声");
    expect(html).toContain("とても助かる取り組みです。");
    expect(html).toContain('href="/bills/bill-1/interview"');
    expect(html).toContain(siteConfig.interviewTone.talkButtonLabel);
  });
});
