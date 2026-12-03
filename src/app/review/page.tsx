import { loadKnowledgeBase } from "@/content";
import { contentDir } from "@/content/config";
import { EtherealScene } from "@/ui/EtherealScene";
import { ReviewList } from "@/ui/ReviewList";
import { reviewAction } from "./actions";

export const dynamic = "force-dynamic";

/** Review page (US5): approve, reject or flag the Insights Claude collected. */
export default function ReviewPage() {
  const items = loadKnowledgeBase(contentDir()).kb.unreviewed();

  return (
    <div className="legible relative">
      <EtherealScene />
      <div className="mx-auto max-w-4xl px-10 pt-16 pb-24">
        <p className="text-[0.85rem] uppercase tracking-[0.4em] text-ink-muted">Review</p>
        <h1 className="mt-4 text-5xl font-light uppercase tracking-[0.2em] text-ink">Unreviewed Insights</h1>
        <p className="mt-6 max-w-2xl text-sm text-ink-muted">
          {items.length
            ? `${items.length} Insight${items.length === 1 ? "" : "s"} collected by Claude await${items.length === 1 ? "s" : ""} your review. Approving removes the Unreviewed badge; rejecting deletes the Insight for good.`
            : "Nothing to review. Every collected Insight has been approved."}
        </p>
        <div className="mt-8">
          <ReviewList items={items} action={reviewAction} />
        </div>
      </div>
    </div>
  );
}
