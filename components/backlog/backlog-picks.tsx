"use client";

import { RefreshCw } from "lucide-react";
import { useState, useTransition } from "react";

import { pickOneBacklogChallengeAction } from "@/lib/actions/backlog";
import type { RecommendationDto } from "@/lib/actions/recommendations";
import { RecommendationCard } from "@/components/games/recommendation-card";
import { Button } from "@/components/ui/button";
import { APP_NAME } from "@/lib/brand";

export function BacklogPicks({
  initialRecommendation,
}: {
  initialRecommendation: RecommendationDto | null;
}) {
  const [recommendation, setRecommendation] =
    useState<RecommendationDto | null>(initialRecommendation);
  const [challenge, setChallenge] = useState<string | null>(
    initialRecommendation
      ? `Play ${initialRecommendation.name} for at least 30 minutes. You don't have to finish it — just give it another shot.`
      : null,
  );
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-4">
      {challenge && (
        <div className="rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm leading-relaxed">
          <p className="font-medium text-foreground">Your backlog challenge</p>
          <p className="mt-1 text-muted-foreground">{challenge}</p>
        </div>
      )}

      {recommendation ? (
        <RecommendationCard recommendation={recommendation} featured />
      ) : (
        <p className="text-sm text-muted-foreground">
          Ask {APP_NAME} what you should finally play from your backlog.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="secondary"
          disabled={pending}
          onClick={() => {
            setMessage(null);
            startTransition(async () => {
              const result = await pickOneBacklogChallengeAction();
              if (!result.ok) {
                setMessage(result.message);
                return;
              }
              setRecommendation(result.recommendation);
              setChallenge(result.challenge.message);
            });
          }}
        >
          <RefreshCw className="size-3.5" />
          {recommendation ? "Another pick" : "Pick a game"}
        </Button>
        {message && (
          <p className="text-sm text-muted-foreground">{message}</p>
        )}
      </div>
    </div>
  );
}
