import { rmSync } from "node:fs";
import { expect, test } from "@playwright/test";

test.afterEach(() => rmSync("tests/e2e/fixtures/content/me", { recursive: true, force: true }));

test("a goal set on the home page is shown before the game, logged after it, and can be mastered", async ({ page }) => {
  await page.goto("/");
  const early = page.getByRole("region", { name: "Early game goal" });
  await early.getByLabel("Early game goal text").fill("Hit level 2 first");
  await early.getByLabel("General Concept for the early game goal").selectOption({ label: "Recall Timing" });
  await early.getByRole("button", { name: "Set goal" }).click();
  await expect(early.getByRole("link", { name: /Recall Timing/ })).toHaveAttribute("href", "/concepts/recall-timing");

  await page.goto("/mid/matchup/orianna--syndra/brief?as=orianna");
  await expect(page.getByRole("region", { name: "Your practice goals" })).toContainText("Hit level 2 first");
  const cooldowns = page.getByRole("region", { name: "Syndra's base cooldowns" });
  await expect(cooldowns).toContainText("120 / 100 / 80 s");
  await expect(cooldowns).toContainText("7 s");

  await page.goto("/mid/matchup/orianna--syndra?as=orianna");
  const verdict = page.getByRole("region", { name: "Your verdict" });
  await verdict.locator("label.verdict-dot").filter({ hasText: "3" }).click();
  await verdict.getByLabel("Confidence").selectOption("high");
  await verdict.getByText("Execution was wrong").click();
  await verdict.getByRole("group", { name: /Hit level 2 first/ }).getByText("Partly met").click();
  await verdict.getByRole("button", { name: "Save" }).click();
  await verdict.getByText("Games logged (1)").click();
  const log = verdict.getByRole("list", { name: "Games logged" });
  await expect(log).toContainText("as Orianna · Execution was wrong");
  await expect(log).toContainText("Hit level 2 first — Partly met");

  // The Verdict keeps its values for the next game; the answers about this game don't carry over.
  await expect(verdict.getByLabel("Confidence")).toHaveValue("high");
  await verdict.getByRole("button", { name: "Save" }).click();
  await page.reload();
  await expect(verdict.getByText("Games logged (1)")).toBeVisible();

  await page.goto("/");
  await early.getByRole("button", { name: "Mastered" }).click();
  await page.getByText("Past goals (1)").click();
  await expect(page.getByRole("list", { name: "Past goals" })).toContainText("Hit level 2 first · Early game · mastered");
});

test("a question stays open until it is answered, then moves to its Section", async ({ page }) => {
  await page.goto("/mid/matchup/orianna--syndra?as=orianna");
  const questions = page.getByRole("region", { name: "Open questions" });
  await questions.getByLabel("New question").fill("How do I stop her E?");
  await questions.getByLabel("Section of the question").selectOption({ label: "Trading patterns" });
  await questions.getByRole("button", { name: "Ask" }).click();
  const open = questions.getByRole("list", { name: "Open questions" });
  await expect(open).toContainText("How do I stop her E?");

  await page.goto("/mid/matchup/orianna--syndra/brief?as=orianna");
  await expect(page.getByRole("region", { name: "Your open questions" })).toContainText("How do I stop her E?");

  await page.goto("/mid/matchup/orianna--syndra?as=orianna");
  await questions.getByLabel("Answer to: How do I stop her E?").fill("Stand off-angle.");
  await questions.getByRole("button", { name: "Answer", exact: true }).click();
  await expect(open).toHaveCount(0);
  await expect(page.locator("#trading-patterns").getByRole("list", { name: "Answered questions on Trading patterns" })).toContainText("Stand off-angle.");
});
