import { EyeOff, Sparkles } from "lucide-react";
import Link from "next/link";

import { getHiddenRecommendationsAction } from "@/lib/actions/recommendations";
import { HiddenBrowser } from "@/components/hidden/hidden-browser";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function HiddenPage() {
  const hidden = await getHiddenRecommendationsAction();

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display flex items-center gap-2 text-3xl md:text-4xl">
          <EyeOff className="size-7 text-primary" />
          Hidden
        </h1>
        <p className="text-muted-foreground">
          Games you marked as not interested. Restore any to make them eligible
          for recommendations again.
        </p>
      </div>

      {hidden.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6">
          <p className="text-sm text-muted-foreground">
            Nothing hidden yet. When you tap Not interested on a recommendation,
            it shows up here.
          </p>
          <Button asChild className="mt-4">
            <Link href="/recommend">
              <Sparkles />
              Find something to play
            </Link>
          </Button>
        </div>
      ) : (
        <HiddenBrowser items={hidden} />
      )}
    </div>
  );
}
