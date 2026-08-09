import {
  Bookmark,
  Clock3,
  EyeOff,
  Gamepad2,
  Layers,
  Library,
  Sparkles,
  Star,
  UserRound,
} from "lucide-react";
import Link from "next/link";

import { getDashboardStatsAction } from "@/lib/actions/library";
import { getLatestRecommendationAction } from "@/lib/actions/recommendations";
import { getSessionUser } from "@/lib/auth";
import { LibrarySyncControls } from "@/components/dashboard/import-button";
import { RecommendationCard } from "@/components/games/recommendation-card";
import { UserAvatar } from "@/components/user/user-avatar";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getSessionUser();
  if (!user) return null;

  let stats = { libraryCount: 0, lastImportedAt: null as Date | null };
  let latest = null as Awaited<ReturnType<typeof getLatestRecommendationAction>>;

  try {
    [stats, latest] = await Promise.all([
      getDashboardStatsAction(),
      getLatestRecommendationAction(),
    ]);
  } catch {
    // DB may be unavailable during local setup — keep the page usable.
  }

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <UserAvatar
            name={user.personaName}
            avatarUrl={user.avatarUrl}
            className="size-11"
          />
          <h1 className="font-display text-3xl md:text-4xl">
            Welcome{user.personaName ? `, ${user.personaName}` : ""}
          </h1>
        </div>
        <p className="text-muted-foreground">
          Your Steam library, ready for a quick pick.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Gamepad2 className="size-4 text-primary" />
            Games in library
          </div>
          <p className="mt-2 font-display text-3xl">{stats.libraryCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Clock3 className="size-4 text-primary" />
            Last imported
          </div>
          <p className="mt-2 font-display text-xl">
            {stats.lastImportedAt
              ? stats.lastImportedAt.toLocaleString()
              : "Never"}
          </p>
        </div>
        <div className="rounded-xl border border-border bg-card p-5">
          <div className="mb-3 flex items-center gap-2 text-sm text-muted-foreground">
            <Library className="size-4 text-primary" />
            Library sync
          </div>
          <LibrarySyncControls />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button asChild size="lg" className="h-10 px-4">
          <Link href="/recommend">
            <Sparkles />
            What should I play?
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="h-10 px-4">
          <Link href="/library">
            <Library />
            Library
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="h-10 px-4">
          <Link href="/saved">
            <Bookmark />
            Saved
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="h-10 px-4">
          <Link href="/personality">
            <UserRound />
            Personality
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="h-10 px-4">
          <Link href="/backlog">
            <Layers />
            Backlog
          </Link>
        </Button>
        <Button asChild variant="outline" size="lg" className="h-10 px-4">
          <Link href="/hidden">
            <EyeOff />
            Hidden
          </Link>
        </Button>
      </div>

      {latest && (
        <section className="space-y-3">
          <h2 className="font-display flex items-center gap-2 text-2xl">
            <Star className="size-5 text-primary" />
            Latest recommendation
          </h2>
          <p className="text-sm text-muted-foreground">
            From your last What should I play? session — separate from backlog
            challenges.
          </p>
          <RecommendationCard
            featured
            recommendation={latest}
            initialAction={latest.action}
          />
        </section>
      )}
    </div>
  );
}
