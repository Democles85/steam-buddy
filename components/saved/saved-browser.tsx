"use client";

import {
  Bookmark,
  BookmarkMinus,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Search,
} from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  updateRecommendationAction,
  type RecommendationDto,
} from "@/lib/actions/recommendations";
import { explanationSearchText } from "@/lib/recommendations";
import { formatPlaytime } from "@/lib/utils";
import {
  CoverGameCard,
  CoverGameGrid,
} from "@/components/games/cover-game-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const PAGE_SIZE = 12;

export function SavedBrowser({ items }: { items: RecommendationDto[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [removedIds, setRemovedIds] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const visible = items.filter((item) => !removedIds.has(item.historyId));
    if (!query) return visible;
    return visible.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.genres.some((genre) => genre.toLowerCase().includes(query)) ||
        explanationSearchText(item.explanation).includes(query),
    );
  }, [items, search, removedIds]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function unsave(historyId: string) {
    setPendingId(historyId);
    startTransition(async () => {
      await updateRecommendationAction({
        historyId,
        action: "shown",
      });
      setPendingId(null);
      setRemovedIds((prev) => new Set(prev).add(historyId));
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:max-w-sm sm:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search saved games…"
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
            className="pl-8"
          />
        </div>
        <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <Bookmark className="size-3.5" />
          {filtered.length} saved {filtered.length === 1 ? "game" : "games"}
        </p>
      </div>

      {pageItems.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No saved games match your search.
        </div>
      ) : (
        <CoverGameGrid>
          {pageItems.map((item) => (
            <CoverGameCard
              key={item.historyId}
              name={item.name}
              steamAppId={item.steamAppId}
              coverUrl={item.coverUrl}
              pending={pending && pendingId === item.historyId}
              subtitle={
                <>
                  {formatPlaytime(item.playtimeMinutes)}
                  {item.genres[0] ? ` · ${item.genres[0]}` : ""}
                  {item.explanation.summary
                    ? ` · ${item.explanation.summary}`
                    : ""}
                </>
              }
              onPrimary={() => {
                window.location.href = `steam://run/${item.steamAppId}`;
              }}
              menuItems={[
                {
                  id: "remove",
                  label: "Remove from saved",
                  icon: BookmarkMinus,
                  onSelect: () => unsave(item.historyId),
                },
                {
                  id: "steam",
                  label: "Steam page",
                  icon: ExternalLink,
                  href: `https://store.steampowered.com/app/${item.steamAppId}`,
                },
              ]}
            />
          ))}
        </CoverGameGrid>
      )}

      {filtered.length > PAGE_SIZE && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-3 py-3">
          <Button
            type="button"
            variant="secondary"
            size="default"
            className="min-w-28"
            disabled={currentPage <= 1}
            onClick={() => setPage((value) => Math.max(1, value - 1))}
          >
            <ChevronLeft />
            Previous
          </Button>
          <p className="text-sm text-muted-foreground">
            Page{" "}
            <span className="font-medium text-foreground">{currentPage}</span> of{" "}
            <span className="font-medium text-foreground">{totalPages}</span>
          </p>
          <Button
            type="button"
            variant="secondary"
            size="default"
            className="min-w-28"
            disabled={currentPage >= totalPages}
            onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
          >
            Next
            <ChevronRight />
          </Button>
        </div>
      )}
    </div>
  );
}
