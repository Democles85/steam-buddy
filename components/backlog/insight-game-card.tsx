"use client";

import { ExternalLink, Gamepad2, ThumbsDown, Trophy } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { useState, useTransition } from "react";

import { markBacklogGameStatusAction } from "@/lib/actions/backlog";
import type { BacklogInsightGame } from "@/lib/backlog/types";
import { formatPlaytime } from "@/lib/utils";
import { CoverGameCard } from "@/components/games/cover-game-card";

export function InsightGameCard({
  game,
  subtitle,
  onDismissed,
}: {
  game: BacklogInsightGame;
  subtitle?: string;
  onDismissed?: (gameId: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [completed, setCompleted] = useState(false);
  const [statusLabel, setStatusLabel] = useState<string | null>(null);

  const lastPlayed = game.lastPlayedAt
    ? formatDistanceToNowStrict(game.lastPlayedAt, { addSuffix: true })
    : "never played";
  const meta =
    subtitle ?? `${formatPlaytime(game.playtimeMinutes)} · ${lastPlayed}`;

  function markStatus(
    status: "COMPLETED" | "NOT_INTERESTED" | "UNPLAYED" | "PLAYING",
  ) {
    startTransition(async () => {
      const result = await markBacklogGameStatusAction({
        gameId: game.id,
        status,
      });
      if (!result.ok) return;
      if (status === "COMPLETED") {
        setCompleted(true);
      } else if (status === "PLAYING" || status === "UNPLAYED") {
        setCompleted(false);
      } else {
        setStatusLabel("Hidden");
        onDismissed?.(game.id);
      }
    });
  }

  return (
    <CoverGameCard
      name={game.name}
      steamAppId={game.steamAppId}
      coverUrl={game.coverUrl}
      subtitle={meta}
      pending={pending}
      completed={completed}
      statusLabel={statusLabel}
      onPrimary={() => {
        window.location.href = `steam://run/${game.steamAppId}`;
      }}
      menuItems={[
        completed
          ? {
              id: "still-playing",
              label: "Still playing",
              icon: Gamepad2,
              onSelect: () => markStatus("PLAYING"),
            }
          : {
              id: "completed",
              label: "Mark completed",
              icon: Trophy,
              onSelect: () => markStatus("COMPLETED"),
            },
        {
          id: "not-interested",
          label: "Not interested",
          icon: ThumbsDown,
          onSelect: () => markStatus("NOT_INTERESTED"),
        },
        {
          id: "steam",
          label: "Steam page",
          icon: ExternalLink,
          href: `https://store.steampowered.com/app/${game.steamAppId}`,
        },
      ]}
    />
  );
}
