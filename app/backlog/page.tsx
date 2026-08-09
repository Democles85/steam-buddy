import { redirect } from "next/navigation";

import {
  getBacklogHealthAction,
  getOrRefreshBacklogRecommendationAction,
} from "@/lib/actions/backlog";
import type { RecommendationDto } from "@/lib/actions/recommendations";
import { getSessionUser, getSteamLoginRedirectUrl } from "@/lib/auth";
import { BacklogDashboard } from "@/components/backlog/backlog-dashboard";

export const dynamic = "force-dynamic";

export default async function BacklogPage() {
  const user = await getSessionUser();
  if (!user) redirect(getSteamLoginRedirectUrl());

  const result = await getBacklogHealthAction();
  if (!result.ok) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        {result.message}
      </div>
    );
  }

  let recommendation: RecommendationDto | null = null;

  if (result.data.stats.backlogSize > 0) {
    // Sticky: reuse the same backlog challenge across refreshes.
    const pick = await getOrRefreshBacklogRecommendationAction();
    if (pick.ok) recommendation = pick.recommendation;
  }

  return (
    <BacklogDashboard
      data={result.data}
      recommendation={recommendation}
    />
  );
}
