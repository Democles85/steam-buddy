import { Bookmark, Sparkles } from "lucide-react";
import Link from "next/link";

import { getSavedRecommendationsAction } from "@/lib/actions/recommendations";
import { SavedBrowser } from "@/components/saved/saved-browser";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function SavedPage() {
  const saved = await getSavedRecommendationsAction();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display flex items-center gap-2 text-3xl md:text-4xl">
          <Bookmark className="size-7 text-primary" />
          Saved
        </h1>
        <p className="text-muted-foreground">
          Games you marked to play later from your recommendations.
        </p>
      </div>

      {saved.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            Nothing saved yet. Generate recommendations and hit Save on a game you
            want to keep.
          </p>
          <Button asChild className="mt-4">
            <Link href="/recommend">
              <Sparkles />
              Find something to play
            </Link>
          </Button>
        </div>
      ) : (
        <SavedBrowser items={saved} />
      )}
    </div>
  );
}
