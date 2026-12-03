import { expect, test } from "@playwright/test";

test("before the game shows the essentials from the side you play, and links to the full page", async ({ page }) => {
  await page.goto("/mid/matchup/akali--zed?as=akali");
  await page.getByRole("link", { name: /Before the game/ }).click();
  await expect(page).toHaveURL(/\/mid\/matchup\/akali--zed\/brief\?as=akali/);

  const theirs = page.getByRole("region", { name: "Respect Zed's spikes" });
  await expect(theirs).toContainText("Level 6");
  await expect(theirs).toContainText("Zed spikes at 6.");
  await expect(page.getByRole("region", { name: "Your spikes" })).toContainText("Level 2");
  await expect(page.getByRole("region", { name: "How you win" })).toContainText("No win conditions noted yet.");

  await page.getByRole("link", { name: "As Zed ⇄" }).click();
  await expect(page.getByRole("region", { name: "Respect Akali's spikes" })).toContainText("Akali spikes at 2.");

  await page.getByRole("link", { name: "Full analysis →" }).click();
  await expect(page).toHaveURL(/\/mid\/matchup\/akali--zed\?as=zed$/);
});
