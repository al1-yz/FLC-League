import { expect, test } from "@playwright/test";

const PAGES = [
  "/",
  "/mid",
  "/mid/orianna",
  "/mid/matchup/orianna--syndra?as=orianna",
  "/mid/matchup/akali--zed?as=akali",
  "/opponents/syndra",
  "/archetypes",
  "/archetypes/mid/assassin--control-mage",
  "/concepts",
  "/concepts/wave-management",
  "/review",
  "/validation",
  "/prototype/stats?lane=mid&champion=orianna",
];

// Antivirus web protection injects its own script into every page it sees, on machines that run it.
// Those requests come from the antivirus, not from the app, so they are not counted.
const INJECTED_BY_ANTIVIRUS = /^https?:\/\/[^/]*\.kaspersky-labs\.com\//;

// SC-010: the running app never talks to the network; only the catalog refresh command does.
test("no page makes a request outside this machine", async ({ page, baseURL }) => {
  const local = new URL(baseURL!).origin;
  const outside: string[] = [];
  page.on("request", (request) => {
    const url = request.url();
    if (!url.startsWith(local) && !url.startsWith("data:") && !url.startsWith("blob:") && !INJECTED_BY_ANTIVIRUS.test(url)) outside.push(url);
  });

  for (const path of PAGES) {
    const response = await page.goto(path, { waitUntil: "networkidle" });
    expect(response?.status(), path).toBe(200);
  }
  expect(outside).toEqual([]);
});
