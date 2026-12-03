import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const file = "tests/e2e/fixtures/content/matchups/mid/akali--orianna.yaml";
const entry = (id: string, section: string, claim: string) =>
  `  - { id: ${id}, section: ${section}, about: both, claim: "${claim}", source: coach-a, link: "https://example.com/${id}", patch: "16.22", noted: 2026-11-10, collectedBy: claude }\n`;

test.beforeEach(() =>
  writeFileSync(
    file,
    "lane: mid\nchampions: [akali, orianna]\ninsights:\n" +
      entry("rv-keep", "overview", "Review me and keep me.") +
      entry("rv-drop", "overview", "Review me and drop me.") +
      entry("rv-other", "early-game", "I live in another Section."),
  ),
);
test.afterEach(() => {
  rmSync(file, { force: true });
  rmSync("tests/e2e/fixtures/content/me", { recursive: true, force: true });
});

test("user reviews collected Insights: refused Conflict, approve, reject", async ({ page }) => {
  await page.goto("/mid/matchup/akali--orianna?as=orianna");
  await expect(page.locator("#overview").getByText("Unreviewed")).toHaveCount(2);

  await page.getByRole("link", { name: /to review/ }).click();
  const subject = page.getByRole("region", { name: "Akali vs Orianna" });
  await expect(subject.getByRole("listitem")).toHaveCount(3);
  await expect(subject).toContainText("Overview · Coach A · Patch 16.22");

  // A Conflict across Sections is refused with a reason.
  await subject.getByLabel("Select for a Conflict: Review me and keep me.").check();
  await subject.getByLabel("Select for a Conflict: I live in another Section.").check();
  await page.getByRole("button", { name: "Flag the two ticked as a Conflict" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "same Section" })).toContainText("Overview and Early game");

  // Approve: leaves the list, and the badge is gone on the Matchup page.
  await subject.getByRole("listitem").filter({ hasText: "Review me and keep me." }).getByRole("button", { name: "Approve" }).click();
  await expect(subject.getByRole("listitem")).toHaveCount(2);

  // Reject: deleted from its file for good.
  page.on("dialog", (dialog) => dialog.accept());
  await subject.getByRole("listitem").filter({ hasText: "Review me and drop me." }).getByRole("button", { name: "Reject" }).click();
  await expect(subject.getByRole("listitem")).toHaveCount(1);
  expect(readFileSync(file, "utf8")).not.toContain("rv-drop");
  expect(readFileSync(file, "utf8")).toContain("rv-keep");

  await page.goto("/mid/matchup/akali--orianna?as=orianna");
  await expect(page.locator("#overview")).toContainText("Review me and keep me.");
  await expect(page.locator("#overview")).not.toContainText("Review me and drop me.");
  await expect(page.locator("#overview").getByText("Unreviewed")).toHaveCount(0);
});
