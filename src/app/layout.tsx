import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { Backdrop } from "@/ui/Backdrop";
import { LiveReload } from "@/ui/LiveReload";
import { TopBar } from "@/ui/TopBar";
import { CommandPalette, type PaletteEntry } from "@/ui/CommandPalette";
import { ScrollDepth } from "@/ui/ScrollDepth";

export const metadata: Metadata = {
  title: "FLC — Full Lane Control",
  description: "Focus. Learn. Climb. A personal study of lane matchups.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const { kb, report } = loadKnowledgeBase(contentDir());
  const lanes = ["mid", "bot"] as const;
  const laneName = { mid: "Mid", bot: "Bot" };
  const entries: PaletteEntry[] = [
    ...lanes.flatMap((lane) => kb.focusChampions(lane).map((c) => ({ label: c.name, hint: `${laneName[lane]} · Focus`, href: `/${lane}/${c.id}`, icon: kb.champion(c.id).icon }))),
    ...lanes.flatMap((lane) =>
      kb.focusChampions(lane).flatMap((c) =>
        kb.matchupsFor(c.id, lane).map((m) => ({
          label: `${c.name} vs ${m.opponent.name}`,
          hint: `${laneName[lane]} · Matchup`,
          href: `/${m.key.replace("/", "/matchup/")}?as=${c.id}`,
          icon: m.opponent.icon,
        })),
      ),
    ),
    ...lanes.flatMap((lane) =>
      kb.focusChampions(lane).flatMap((c) =>
        kb.matchupsFor(c.id, lane).map((m) => ({
          label: `${c.name} vs ${m.opponent.name}`,
          hint: "Before the game",
          href: `/${m.key.replace("/", "/matchup/")}/brief?as=${c.id}`,
          icon: m.opponent.icon,
        })),
      ),
    ),
    ...kb.concepts().map((c) => ({ label: c.name, hint: "Concept", href: `/concepts/${c.id}` })),
    ...kb.archetypeMatchups().map((a) => ({ label: `${a.names[0]} vs ${a.names[1]}`, hint: `${laneName[a.lane]} · Archetypes`, href: `/archetypes/${a.key}` })),
    ...lanes.map((lane) => ({ label: `${laneName[lane]} lane`, hint: "Lane", href: `/${lane}` })),
    { label: "Review", hint: "Page", href: "/review" },
    { label: "Content report", hint: "Page", href: "/validation" },
    ...kb.champions().map((c) => ({ label: c.name, hint: "Opponent", href: `/opponents/${c.id}`, icon: c.icon })),
  ];

  return (
    <html lang="en" className={GeistSans.variable}>
      <body className="flex min-h-screen flex-col">
        <Backdrop />
        <LiveReload />
        <ScrollDepth />
        <CommandPalette entries={entries} />
        <TopBar mid={kb.focusChampions("mid")} bot={kb.focusChampions("bot")} patch={kb.currentPatch()} issues={report.issues.length} unreviewed={kb.unreviewed().length} />
        <main className="flex-1">{children}</main>
        <footer className="mx-auto max-w-4xl px-10 py-6 text-center text-[0.8rem] leading-relaxed text-ink-faint">
          FLC isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or
          anyone officially involved in producing or managing Riot Games properties. Riot Games, and all
          associated properties are trademarks or registered trademarks of Riot Games, Inc.
        </footer>
      </body>
    </html>
  );
}
