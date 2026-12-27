import { rmSync } from "node:fs";
import { expect, test } from "@playwright/test";

test.afterEach(() => rmSync("tests/e2e/fixtures/content/me", { recursive: true, force: true }));

test("user learns a General Concept, notes it, and follows Applied in to a Matchup Section and back", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "General Concepts" }).click();
  await page.getByRole("link", { name: /Wave Management/ }).click();

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Wave Management");
  const notes = page.getByRole("region", { name: "Coach notes" });
  await expect(notes).toContainText("Freeze near your tower");
  await expect(notes).toContainText("noted 2026-11-10");
  await expect(notes).not.toContainText("Patch");

  await page.getByLabel("Your note on Wave Management").fill("Crash the wave before roaming.");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("list", { name: "Your notes on Wave Management" })).toContainText("Crash the wave before roaming.");

  await page.getByRole("region", { name: "Applied in" }).getByRole("link", { name: /Orianna vs Syndra/ }).click();
  await expect(page).toHaveURL(/\/mid\/matchup\/orianna--syndra#trading-patterns/);
  await page.locator("#trading-patterns").getByRole("link", { name: /Wave Management/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Wave Management");
});

test("an empty General Concept shows a gap marker", async ({ page }) => {
  await page.goto("/concepts/tempo");
  await expect(page.getByRole("region", { name: "Coach notes" })).toContainText("Awaiting coach notes.");
});

test("the Statistics Section shows each Third-party Reference on its own, and own statistics say when there are too few games", async ({ page }) => {
  await page.goto("/mid/matchup/akali--zed?as=akali");
  const references = page.getByRole("list", { name: "Third-party references" }).getByRole("listitem");
  await expect(references).toHaveCount(2);
  await expect(references.nth(0)).toContainText("Akali · Emerald+ · Patch 16.22");
  await expect(references.nth(0)).toContainText("48.9%");
  await expect(references.nth(0)).toContainText("412 games · recorded 2026-11-10");
  await expect(references.nth(0).getByRole("link", { name: "Stats Site" })).toHaveAttribute("href", "https://example.com/stats/akali-vs-zed");

  await expect(references.nth(1)).toContainText("Patches 16.20–16.22");
  await expect(references.nth(1)).toContainText("insufficient data (37 games)");
  await expect(references.nth(1)).not.toContainText("62.1");

  await expect(page.locator("#statistics")).toContainText("insufficient data (0 games)");
});

test("every top bar item is a link, and a whole Matchup row opens the Matchup", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main" });
  await nav.getByRole("link", { name: "Mid lane" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Mid lane");
  await page.getByRole("main").getByRole("link", { name: "Orianna" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Orianna");

  await page.getByRole("row", { name: /vs Syndra/ }).getByRole("cell").nth(3).click();
  await expect(page).toHaveURL(/\/mid\/matchup\/orianna--syndra\?as=orianna/);
});

test("pressing / opens search, and Enter jumps to the first match", async ({ page }) => {
  await page.goto("/mid");
  await expect(page.locator("html")).toHaveAttribute("data-live", "ready");
  await page.keyboard.press("/");
  const search = page.getByRole("dialog", { name: "Search FLC" });
  await search.getByLabel("Search").fill("ori syn");
  await expect(search.getByRole("option").first()).toContainText("Orianna vs Syndra");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/mid\/matchup\/orianna--syndra\?as=orianna/);
});

test("a General Concept with an article reads as one text, signs named strategies and ends with References", async ({ page }) => {
  await page.goto("/concepts/recall-timing");
  const article = page.getByRole("region", { name: "Recall Timing" });
  await expect(article).toContainText("A recall is planned before the game.");
  await expect(article.getByRole("heading", { name: "What to buy" })).toBeVisible();
  await expect(article.getByText("7-minute recall")).toBeVisible();
  await expect(article.getByRole("link", { name: "Coach Curtis" })).toHaveAttribute("href", "https://www.youtube.com/watch?v=e2e&t=34");
  await expect(page.getByRole("region", { name: "Coach notes" })).toHaveCount(0);
  await expect(page.getByRole("region", { name: "References" })).toContainText("Coach Curtis. youtube.com/watch?v=e2e @ 0:34");
});
