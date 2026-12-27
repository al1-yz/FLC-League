import { rmSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { lanesOf, readLane } from "../../src/games/sheet";
import { openStore } from "../../src/games/store";
import { buildMatch, buildTimeline } from "../games/build";

const CONTENT = "tests/e2e/fixtures/content";
const clean = () => {
  rmSync(`${CONTENT}/games`, { recursive: true, force: true });
  rmSync(`${CONTENT}/me/game-notes.yaml`, { force: true });
};

test.beforeEach(clean);
test.afterEach(clean);

function collect() {
  const store = openStore(CONTENT);
  const add = (id: string, server: "br" | "kr", lead: object, lp: number) => {
    const match = buildMatch({ id, mid: ["Syndra", "Orianna"] });
    store.addRanked({ matchId: id, patch: "16.24", server }, [{ game: readLane(match, lanesOf(match)[0], buildTimeline(30, lead)), rank: { tier: "CHALLENGER", lp, champion: "syndra", exact: true } }], []);
  };
  add("BR1_1", "br", { gold: 300, cs: 4 }, 900);
  add("KR_1", "kr", { gold: 100, cs: 2 }, 1800);
  add("BR1_2", "br", { gold: 2400, cs: 20 }, 800);
  add("KR_2", "kr", { gold: 1000, cs: 44 }, 700);
  store.saveRun(new Date("2026-12-27T10:00:00Z"), new Date("2026-12-27T11:00:00Z"), { lanes: 4 });
  store.close();
}

test("the Games page explains itself before anything was collected", async ({ page }) => {
  await page.goto("/mid/matchup/orianna--syndra?as=orianna");
  await page.getByRole("link", { name: "Games →" }).click();
  await expect(page.getByRole("region", { name: "Challenger games" })).toContainText("Nothing has been collected yet. Run npm run games:collect");
});

test("Challenger games come by LP, and stomps by any gap, server and side", async ({ page }) => {
  collect();
  await page.goto("/mid/matchup/orianna--syndra/games?as=orianna");
  const rows = page.locator("tbody tr");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("1,800 LP · Syndra");
  await expect(rows.first()).toContainText("−100");

  await page.getByRole("link", { name: "Stomps 2" }).click();
  await expect(rows.first()).toContainText("−2,400");
  await page.getByRole("group", { name: "Biggest gap in" }).getByRole("link", { name: "CS" }).click();
  await expect(rows.first()).toContainText("−44");
  await page.getByRole("group", { name: "Server" }).getByRole("link", { name: "Brazil" }).click();
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText("−2,400");
  await page.getByRole("link", { name: "Orianna crushed" }).click();
  await expect(page.getByText("No collected game matches these filters.")).toBeVisible();
});

test("a pro game opens as a sheet, and its note shows in the list", async ({ page }) => {
  const store = openStore(CONTENT);
  const match = buildMatch({ id: "LOLTMNT_1", mid: ["Orianna", "Syndra"] });
  const events = [
    { type: "ITEM_PURCHASED", timestamp: 10_000, participantId: 3, itemId: 1056 },
    { type: "ITEM_PURCHASED", timestamp: 245_000, participantId: 3, itemId: 1026 },
    { type: "LEVEL_UP", timestamp: 95_000, participantId: 3, level: 2 },
    { type: "CHAMPION_KILL", timestamp: 300_000, killerId: 3, victimId: 8, assistingParticipantIds: [2] },
  ];
  store.addPro({
    ...readLane(match, lanesOf(match)[0], buildTimeline(30, { gold: 700 }, events)),
    date: new Date().toISOString().slice(0, 10),
    pro: { players: ["Chovy", "Faker"], teams: ["Gen.G", "T1"], tournament: "LCK", pageUrl: "https://lol.fandom.com/wiki/LCK" },
  });
  store.close();

  await page.goto("/mid/matchup/orianna--syndra/games?as=orianna");
  await expect(page.getByRole("region", { name: "Reference players" })).toContainText("Chovy on Orianna, last 12 months.");
  await page.getByRole("link", { name: "Won the game" }).click();
  await expect(page.getByRole("img", { name: /^Gold per minute/ })).toBeVisible();
  const timings = page.getByRole("table", { name: "Timings and setup" });
  await expect(timings.getByRole("row", { name: /Level 2/ })).toContainText("1:35");
  await expect(timings.getByRole("row", { name: /First back/ })).toContainText("4:05");
  await expect(page.getByRole("region", { name: "Kills in the lane" })).toContainText("Orianna killed Syndra (with leesin)");

  await page.getByLabel("What decided it?").fill("Took level 2 first.");
  await page.getByRole("button", { name: "Save note" }).click();
  await expect(page.getByText(/^Saved /)).toBeVisible();
  await page.getByRole("link", { name: "← All games" }).click();
  await expect(page.getByText("Took level 2 first.")).toBeVisible();
});

test("statistics appear from 100 games on, on every page that shows them, and own games stay out", async ({ page }) => {
  const store = openStore(CONTENT);
  for (let i = 0; i < 120; i++) {
    const match = buildMatch({ id: `BR1_${i}`, mid: ["Syndra", "Orianna"], blueWins: i % 2 === 0 });
    const game = readLane(match, lanesOf(match)[0], buildTimeline(30, { gold: 250 }));
    const about = { matchId: `BR1_${i}`, patch: "16.24", server: "br" as const };
    if (i < 100) store.addRanked(about, [{ game, rank: { tier: "EMERALD", exact: false } }], []);
    else store.addOwn(about, { game, side: 0 });
  }
  store.saveRun(new Date("2026-12-27T10:00:00Z"), new Date("2026-12-27T11:00:00Z"), { lanes: 120 });
  store.close();

  await page.goto("/mid/orianna");
  await expect(page.getByRole("row", { name: /vs Syndra/ })).toContainText("3 / 5");
  await expect(page.getByRole("row", { name: /vs Syndra/ })).toContainText("50.0% of 100 games");

  await page.goto("/mid/matchup/orianna--syndra?as=orianna");
  await expect(page.locator("#statistics")).toContainText("Orianna wins 50.0% · difficulty 3 / 5");
  await page.getByRole("link", { name: "All statistics →" }).click();
  await expect(page.getByRole("table", { name: "Average gap at 15 minutes" }).getByRole("row", { name: /Gold/ })).toContainText("−250");
  await page.getByRole("group", { name: "Rank" }).getByRole("link", { name: "Diamond" }).click();
  await expect(page.getByRole("region", { name: "Statistics" })).toContainText("insufficient data (0 games)");

  await page.getByRole("link", { name: "Yours 20" }).click();
  await expect(page.locator("tbody tr")).toHaveCount(20);
  await expect(page.locator("tbody tr").first()).toContainText("you played Orianna");
});

test("one of your games is compared with Chovy's, and the shorter line ends", async ({ page }) => {
  const store = openStore(CONTENT);
  const date = new Date().toISOString().slice(0, 10);
  const level = (seconds: number, participantId: number) => [{ type: "LEVEL_UP", timestamp: seconds * 1000, participantId, level: 2 }];
  const own = buildMatch({ id: "BR1_9", mid: ["Syndra", "Orianna"], date });
  store.addOwn({ matchId: "BR1_9", patch: "16.24", server: "br" }, { game: readLane(own, lanesOf(own)[0], buildTimeline(30, { gold: 500 }, level(125, 8))), side: 0 });
  const pro = buildMatch({ id: "LOLTMNT_2", mid: ["Orianna", "Syndra"], minutes: 20 });
  store.addPro({
    ...readLane(pro, lanesOf(pro)[0], buildTimeline(20, { gold: 700 }, level(95, 3))),
    date,
    pro: { players: ["Chovy", "Faker"], teams: ["Gen.G", "T1"], tournament: "LCK", pageUrl: "https://lol.fandom.com/wiki/LCK" },
  });
  store.close();

  await page.goto("/mid/matchup/orianna--syndra/games/BR1_9?as=syndra");
  await page.getByRole("link", { name: "Compare with a reference game" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Orianna vs Syndra");
  await expect(page.getByText(/which you lost, next to Chovy, LCK/)).toBeVisible();
  const row = (name: string) => page.getByRole("table", { name: "Timings and setup in both games" }).getByRole("row", { name });
  await expect(row("Level 2").getByRole("cell")).toHaveText(["2:05", "1:35"]);
  await expect(row("Gold ahead of the opponent at 15").getByRole("cell")).toHaveText(["−500", "+700"]);
  const gold = page.getByRole("img", { name: "Gold per minute: You and Chovy, LCK" });
  await expect(gold).toBeVisible();
  await gold.hover({ position: { x: (await gold.boundingBox())!.width - 6, y: 40 } });
  await expect(page.locator("figure").first()).toContainText("ended");
});

test("a pro game attached to a General Concept opens its sheet, and leads back", async ({ page }) => {
  await page.goto("/concepts/recall-timing");
  const games = page.getByRole("region", { name: "See it in a pro game" });
  await expect(games).toContainText("Watch the wave before the first recall.");
  await expect(games).toContainText("arrives with the next npm run games:collect");

  const store = openStore(CONTENT);
  const match = buildMatch({ id: "LOLTMNT01_7", mid: ["Syndra", "Orianna"], date: "2024-05-11" });
  store.addPro({
    ...readLane(match, lanesOf(match)[0], buildTimeline(30)),
    date: "2024-05-11",
    pro: { players: ["Chovy", "Creme"], teams: ["Gen.G", "TES"], tournament: "MSI 2024", pageUrl: "https://lol.fandom.com/wiki/MSI" },
  });
  store.close();
  await page.reload();
  await games.getByRole("link", { name: "Open the game sheet →" }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Syndra vs Orianna");
  await page.getByRole("link", { name: "← Recall Timing" }).click();
  await expect(games).toBeVisible();
});
