import { describe, expect, it } from "vitest";
import {
  getElectionInterviewChatLink,
  getElectionInterviewDisclosureLink,
  getElectionInterviewLPLink,
  getElectionSpecialLink,
  resolveInterviewLinks,
} from "./interview-links";

describe("election interview links", () => {
  it("builds election special and interview routes", () => {
    expect(getElectionSpecialLink("mayor-2026")).toBe("/elections/mayor-2026");
    expect(getElectionInterviewLPLink("mayor-2026")).toBe(
      "/elections/mayor-2026/interview"
    );
    expect(getElectionInterviewDisclosureLink("mayor-2026")).toBe(
      "/elections/mayor-2026/interview/disclosure"
    );
    expect(getElectionInterviewChatLink("mayor-2026")).toBe(
      "/elections/mayor-2026/interview/chat"
    );
  });

  it("resolves election links when electionSlug is provided", () => {
    expect(
      resolveInterviewLinks({
        billId: null,
        electionSlug: "mayor-2026",
      })
    ).toEqual({
      backLink: "/elections/mayor-2026",
      lpLink: "/elections/mayor-2026/interview",
      disclosureLink: "/elections/mayor-2026/interview/disclosure",
      chatLink: "/elections/mayor-2026/interview/chat",
    });
  });

  it("resolves bill links with previewToken when electionSlug is absent", () => {
    expect(
      resolveInterviewLinks({
        billId: "bill-1",
        previewToken: "tok",
      })
    ).toEqual({
      backLink: "/preview/bills/bill-1?token=tok",
      lpLink: "/preview/bills/bill-1/interview?token=tok",
      disclosureLink: "/preview/bills/bill-1/interview/disclosure?token=tok",
      chatLink: "/preview/bills/bill-1/interview/chat?token=tok",
    });
  });
});
