"use client";

import { useMemo, useState, type ReactNode } from "react";

import { calculateBacklogReport } from "@/lib/backlog/calculate";
import { applyBacklogFilters } from "@/lib/backlog/filters";
import {
  pickBarelyPlayedGames,
  pickFinishStartedGames,
  pickForgottenGames,
} from "@/lib/backlog/insights";
import {
  fromBacklogGameDto,
  type BacklogGameDto,
} from "@/lib/backlog/serialize";
import { formatPlaytime } from "@/lib/utils";
import {
  BacklogFiltersForm,
  type BacklogFilterState,
} from "@/components/backlog/backlog-filters";
import { InsightGameCard } from "@/components/backlog/insight-game-card";
import { CoverGameGrid } from "@/components/games/cover-game-card";

function InsightSection({
  title,
  description,
  empty,
  children,
}: {
  title: string;
  description: string;
  empty: boolean;
  children: ReactNode;
}) {
  if (empty) return null;
  return (
    <section className="space-y-3">
      <div className="border-b border-border/50 pb-3">
        <h3 className="font-display text-xl">{title}</h3>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <CoverGameGrid>{children}</CoverGameGrid>
    </section>
  );
}

export function BacklogExplore({
  games,
  config,
}: {
  games: BacklogGameDto[];
  config: {
    unplayedThresholdMinutes: number;
    abandonedAfterDays: number;
    lowPlaytimeThresholdMinutes: number;
  };
}) {
  const [filters, setFilters] = useState<BacklogFilterState>({
    status: "",
    genre: "",
    maxPlaytimeHours: "",
    unplayedThresholdMinutes: config.unplayedThresholdMinutes,
    abandonedAfterDays: config.abandonedAfterDays,
  });
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(new Set());

  const library = useMemo(
    () => games.map(fromBacklogGameDto).filter((g) => !hiddenIds.has(g.id)),
    [games, hiddenIds],
  );

  const lists = useMemo(() => {
    const report = calculateBacklogReport(library, {
      unplayedThresholdMinutes: filters.unplayedThresholdMinutes,
      abandonedAfterDays: filters.abandonedAfterDays,
    });

    const filtered = applyBacklogFilters(report.classified, {
      status: filters.status
        ? (filters.status as
            | "UNPLAYED"
            | "STARTED"
            | "PLAYING"
            | "ABANDONED"
            | "COMPLETED"
            | "NOT_INTERESTED"
            | "BACKLOG")
        : undefined,
      genre: filters.genre || undefined,
      maxPlaytimeHours: filters.maxPlaytimeHours
        ? Number(filters.maxPlaytimeHours)
        : undefined,
    });

    return {
      forgotten: pickForgottenGames(filtered),
      barelyPlayed: pickBarelyPlayedGames(filtered),
      finishStarted: pickFinishStartedGames(filtered),
    };
  }, [library, filters]);

  const listCount =
    lists.forgotten.length +
    lists.barelyPlayed.length +
    lists.finishStarted.length;

  const hasListFilters = Boolean(
    filters.status || filters.genre || filters.maxPlaytimeHours,
  );

  return (
    <section className="space-y-5">
      <div>
        <h2 className="font-display text-2xl">Games worth revisiting</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Forgotten, barely touched, or ready to finish.
        </p>
      </div>

      <BacklogFiltersForm
        value={filters}
        onChange={setFilters}
        resultCount={listCount}
        defaultUnplayedThreshold={config.unplayedThresholdMinutes}
        defaultAbandonedAfterDays={config.abandonedAfterDays}
      />

      {listCount === 0 ? (
        <div className="rounded-2xl border border-dashed border-border/80 bg-secondary/20 px-5 py-8 text-center">
          <p className="font-medium">No games match these filters</p>
          <p className="mt-1 text-sm text-muted-foreground">
            {hasListFilters
              ? "Try clearing a filter or switching status."
              : "Sync more of your library, or come back after a few sessions."}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          <InsightSection
            title="You might have forgotten these"
            description="Started once, quiet for a long time — still unfinished."
            empty={lists.forgotten.length === 0}
          >
            {lists.forgotten.map((game) => (
              <InsightGameCard
                key={game.id}
                game={game}
                onDismissed={(id) =>
                  setHiddenIds((prev) => new Set(prev).add(id))
                }
              />
            ))}
          </InsightSection>

          <InsightSection
            title="You barely gave these a chance"
            description="A little playtime, not enough to know the vibe yet."
            empty={lists.barelyPlayed.length === 0}
          >
            {lists.barelyPlayed.map((game) => (
              <InsightGameCard
                key={game.id}
                game={game}
                subtitle={`${formatPlaytime(game.playtimeMinutes)} played`}
                onDismissed={(id) =>
                  setHiddenIds((prev) => new Set(prev).add(id))
                }
              />
            ))}
          </InsightSection>

          <InsightSection
            title="Finish what you started"
            description="Meaningful time invested — still not marked completed."
            empty={lists.finishStarted.length === 0}
          >
            {lists.finishStarted.map((game) => (
              <InsightGameCard
                key={game.id}
                game={game}
                onDismissed={(id) =>
                  setHiddenIds((prev) => new Set(prev).add(id))
                }
              />
            ))}
          </InsightSection>
        </div>
      )}
    </section>
  );
}
