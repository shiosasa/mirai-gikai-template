// @vitest-environment jsdom

import { homepageDefaults } from "@mirai-gikai/shared/homepage/content";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { createElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MinutesModeToggle } from "./minutes-mode-toggle";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

afterEach(cleanup);

describe("MinutesModeToggle", () => {
  it("toggles plenaryOnlyMinutes and saves via onSave", async () => {
    const saves: { plenaryOnlyMinutes: string; revision: number }[] = [];
    render(
      createElement(MinutesModeToggle, {
        initial: { content: { ...homepageDefaults }, revision: 2 },
        onSave: async (content, revision) => {
          saves.push({
            plenaryOnlyMinutes: content.plenaryOnlyMinutes,
            revision,
          });
          return { data: { content, revision: revision + 1 } };
        },
      })
    );

    const checkbox = screen.getByLabelText(/本会議のみ（定例会・臨時会）/);
    expect((checkbox as HTMLInputElement).getAttribute("aria-checked")).toBe(
      "false"
    );

    fireEvent.click(checkbox);
    fireEvent.click(screen.getByRole("button", { name: "表示モードを保存" }));

    await waitFor(() => expect(saves).toHaveLength(1));
    expect(saves[0]).toEqual({ plenaryOnlyMinutes: "true", revision: 2 });
    expect(screen.getByRole("status").textContent).toContain("定例会・臨時会");
  });
});
