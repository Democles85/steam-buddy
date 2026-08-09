"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gamepad2,
  Search,
  Tags,
  Trophy,
} from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { useMemo, useState, useTransition } from "react";

import { markBacklogGameStatusAction } from "@/lib/actions/backlog";
import { getLibraryGamesAction } from "@/lib/actions/library";
import { formatPlaytime } from "@/lib/utils";
import {
  CoverGameCard,
  CoverGameGrid,
} from "@/components/games/cover-game-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

export function LibraryBrowser() {
  const [search, setSearch] = useState("");
  const [genre, setGenre] = useState("");
  const [sort, setSort] = useState<"name" | "playtime" | "recent">("name");
  const [page, setPage] = useState(1);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [completedIds, setCompletedIds] = useState<Set<string>>(new Set());

  const query = useQuery({
    queryKey: ["library", search, genre, sort, page],
    queryFn: () =>
      getLibraryGamesAction({
        search,
        genre,
        sort,
        page,
        pageSize: 24,
      }),
  });

  const totalPages = useMemo(() => {
    if (!query.data) return 1;
    return Math.max(1, Math.ceil(query.data.total / 24));
  }, [query.data]);

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search your library…"
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
            className="pl-8"
          />
        </div>
        <div className="relative">
          <Tags className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Filter genre…"
            value={genre}
            onChange={(event) => {
              setPage(1);
              setGenre(event.target.value);
            }}
            className="pl-8"
          />
        </div>
        <div className="relative">
          <ArrowUpDown className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <select
            className="h-8 w-full rounded-lg border border-border bg-input py-1 pr-2 pl-8 text-sm"
            value={sort}
            onChange={(event) => {
              setPage(1);
              setSort(event.target.value as typeof sort);
            }}
          >
            <option value="name">Sort by name</option>
            <option value="playtime">Sort by playtime</option>
            <option value="recent">Sort by recent</option>
          </select>
        </div>
      </div>

      {query.isLoading && (
        <CoverGameGrid>
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="aspect-[3/4] w-full rounded-xl" />
          ))}
        </CoverGameGrid>
      )}

      {query.data && (
        <>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Gamepad2 className="size-3.5" />
            {query.data.total} games
          </p>
          <CoverGameGrid>
            {query.data.games.map((game) => {
              const completed =
                game.status === "COMPLETED" || completedIds.has(game.gameId);
              const lastPlayed = game.lastPlayedAt
                ? formatDistanceToNowStrict(new Date(game.lastPlayedAt), {
                    addSuffix: true,
                  })
                : "never played";
              const genreHint = game.genres.slice(0, 2).join(" · ");

              return (
                <CoverGameCard
                  key={game.id}
                  name={game.name}
                  steamAppId={game.steamAppId}
                  coverUrl={game.coverUrl}
                  pending={pending && pendingId === game.gameId}
                  completed={completed}
                  subtitle={
                    <>
                      {formatPlaytime(game.playtimeMinutes)} · {lastPlayed}
                      {genreHint ? ` · ${genreHint}` : ""}
                    </>
                  }
                  badge={
                    game.rating != null ? (
                      <Badge
                        variant="secondary"
                        className="border-white/10 bg-black/55 text-white backdrop-blur-sm"
                      >
                        {game.rating.toFixed(0)}
                      </Badge>
                    ) : null
                  }
                  onPrimary={() => {
                    window.location.href = `steam://run/${game.steamAppId}`;
                  }}
                  menuItems={[
                    completed
                      ? {
                          id: "still-playing",
                          label: "Still playing",
                          icon: Gamepad2,
                          onSelect: () => {
                            setPendingId(game.gameId);
                            startTransition(async () => {
                              const result = await markBacklogGameStatusAction({
                                gameId: game.gameId,
                                status: "PLAYING",
                              });
                              setPendingId(null);
                              if (result.ok) {
                                setCompletedIds((prev) => {
                                  const next = new Set(prev);
                                  next.delete(game.gameId);
                                  return next;
                                });
                                void query.refetch();
                              }
                            });
                          },
                        }
                      : {
                          id: "completed",
                          label: "Mark completed",
                          icon: Trophy,
                          onSelect: () => {
                            setPendingId(game.gameId);
                            startTransition(async () => {
                              const result = await markBacklogGameStatusAction({
                                gameId: game.gameId,
                                status: "COMPLETED",
                              });
                              setPendingId(null);
                              if (result.ok) {
                                setCompletedIds((prev) =>
                                  new Set(prev).add(game.gameId),
                                );
                                void query.refetch();
                              }
                            });
                          },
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
            })}
          </CoverGameGrid>
          <div className="mt-2 flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-3">
            <Button
              type="button"
              variant="secondary"
              size="default"
              disabled={page <= 1}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="min-w-28"
            >
              <ChevronLeft />
              Previous
            </Button>
            <p className="text-sm text-muted-foreground">
              Page <span className="font-medium text-foreground">{page}</span> of{" "}
              <span className="font-medium text-foreground">{totalPages}</span>
            </p>
            <Button
              type="button"
              variant="secondary"
              size="default"
              disabled={page >= totalPages}
              onClick={() => setPage((value) => value + 1)}
              className="min-w-28"
            >
              Next
              <ChevronRight />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
