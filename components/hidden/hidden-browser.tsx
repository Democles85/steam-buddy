"use client";

import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ExternalLink,
  Search,
} from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import {
  clearHiddenGamesAction,
  restoreHiddenGameAction,
  type RecommendationDto,
} from "@/lib/actions/recommendations";
import { formatPlaytime } from "@/lib/utils";
import {
  CoverGameCard,
  CoverGameGrid,
} from "@/components/games/cover-game-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const PAGE_SIZE = 12;

export function HiddenBrowser({ items }: { items: RecommendationDto[] }) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [restoredIds, setRestoredIds] = useState<Set<string>>(new Set());
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    const visible = items.filter((item) => !restoredIds.has(item.historyId));
    if (!query) return visible;
    return visible.filter(
      (item) =>
        item.name.toLowerCase().includes(query) ||
        item.genres.some((genre) => genre.toLowerCase().includes(query)),
    );
  }, [items, search, restoredIds]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (currentPage - 1) * PAGE_SIZE,
    currentPage * PAGE_SIZE,
  );

  function restore(historyId: string) {
    setPendingId(historyId);
    setMessage(null);
    startTransition(async () => {
      const result = await restoreHiddenGameAction({ historyId });
      setPendingId(null);
      if (!result.ok) {
        setMessage(result.message ?? "Could not restore game.");
        return;
      }
      setRestoredIds((prev) => new Set(prev).add(historyId));
      router.refresh();
    });
  }

  function clearAll() {
    setMessage(null);
    startTransition(async () => {
      const result = await clearHiddenGamesAction();
      if (!result.ok) {
        setMessage(result.message ?? "Could not clear hidden games.");
        return;
      }
      setMessage(
        result.restored
          ? `Restored ${result.restored} game${result.restored === 1 ? "" : "s"} to recommendations.`
          : "No hidden games to restore.",
      );
      setRestoredIds(new Set(items.map((item) => item.historyId)));
      router.refresh();
    });
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative sm:max-w-sm sm:flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search hidden games…"
            value={search}
            onChange={(event) => {
              setPage(1);
              setSearch(event.target.value);
            }}
            className="pl-8"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <EyeOff className="size-3.5" />
            {filtered.length} hidden {filtered.length === 1 ? "game" : "games"}
          </p>
          {items.length > 0 && filtered.length > 0 && (
            <Button
              size="sm"
              variant="outline"
              disabled={pending}
              onClick={clearAll}
            >
              <Eye />
              Restore all
            </Button>
          )}
        </div>
      </div>

      {message && <p className="text-sm text-muted-foreground">{message}</p>}

      {pageItems.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
          No hidden games match your search.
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
              primaryLabel="Restore"
              onPrimary={() => restore(item.historyId)}
              subtitle={`${formatPlaytime(item.playtimeMinutes)} · Hidden from picks`}
              badge={
                <Badge
                  variant="secondary"
                  className="border-white/10 bg-black/55 text-white backdrop-blur-sm"
                >
                  Hidden
                </Badge>
              }
              menuItems={[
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
