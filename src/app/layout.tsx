import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { Backdrop } from "@/ui/Backdrop";
import { LiveReload } from "@/ui/LiveReload";
import { TopBar } from "@/ui/TopBar";

export const metadata: Metadata = {
  title: "FLC — Full Lane Control",
  description: "Focus. Learn. Climb. A personal study of lane matchups.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const { kb, report } = loadKnowledgeBase(contentDir());

  return (
    <html lang="en" className={GeistSans.variable}>
      <body className="flex min-h-screen flex-col">
        <Backdrop />
        <LiveReload />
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
