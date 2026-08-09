"use client";

import { Filter, Settings2, X } from "lucide-react";
import { useState } from "react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const STATUS_CHIPS = [
  { value: "", label: "All" },
  { value: "BACKLOG", label: "Backlog" },
  { value: "UNPLAYED", label: "Unplayed" },
  { value: "STARTED", label: "Started" },
  { value: "PLAYING", label: "Playing" },
  { value: "ABANDONED", label: "Abandoned" },
  { value: "COMPLETED", label: "Completed" },
  { value: "NOT_INTERESTED", label: "Not interested" },
] as const;

export type BacklogFilterState = {
  status: string;
  genre: string;
  maxPlaytimeHours: string;
  unplayedThresholdMinutes: number;
  abandonedAfterDays: number;
};

export function BacklogFiltersForm({
  value,
  onChange,
  resultCount,
  defaultUnplayedThreshold,
  defaultAbandonedAfterDays,
}: {
  value: BacklogFilterState;
  onChange: (next: BacklogFilterState) => void;
  resultCount?: number;
  defaultUnplayedThreshold: number;
  defaultAbandonedAfterDays: number;
}) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hasActiveFilters =
    Boolean(value.status) ||
    Boolean(value.genre) ||
    Boolean(value.maxPlaytimeHours) ||
    value.unplayedThresholdMinutes !== defaultUnplayedThreshold ||
    value.abandonedAfterDays !== defaultAbandonedAfterDays;

  return (
    <div className="space-y-4 rounded-2xl border border-border/80 bg-card/80 p-4 md:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Filter className="size-4 text-primary" />
            <h3 className="font-display text-lg">Browse games</h3>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Filters update instantly
            {typeof resultCount === "number" ? ` · ${resultCount} shown` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-8"
            onClick={() => setShowAdvanced((v) => !v)}
          >
            <Settings2 className="size-3.5" />
            {showAdvanced ? "Hide settings" : "Thresholds"}
          </Button>
          {hasActiveFilters && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-8"
              onClick={() => {
                onChange({
                  status: "",
                  genre: "",
                  maxPlaytimeHours: "",
                  unplayedThresholdMinutes: defaultUnplayedThreshold,
                  abandonedAfterDays: defaultAbandonedAfterDays,
                });
              }}
            >
              <X className="size-3.5" />
              Clear
            </Button>
          )}
        </div>
      </div>

      <div
        className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        role="tablist"
        aria-label="Status filter"
      >
        {STATUS_CHIPS.map((chip) => {
          const active = value.status === chip.value;
          return (
            <button
              key={chip.value || "all"}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChange({ ...value, status: chip.value })}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1.5 text-sm transition",
                active
                  ? "border-primary/50 bg-primary/15 text-foreground"
                  : "border-border/80 bg-background/40 text-muted-foreground hover:border-primary/30 hover:text-foreground",
              )}
            >
              {chip.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="backlog-genre" className="text-xs text-muted-foreground">
            Genre
          </Label>
          <Input
            id="backlog-genre"
            value={value.genre}
            onChange={(event) =>
              onChange({ ...value, genre: event.target.value })
            }
            placeholder="e.g. rpg, shooter…"
            className="h-9"
          />
        </div>
        <div className="space-y-1.5">
          <Label
            htmlFor="backlog-max-hours"
            className="text-xs text-muted-foreground"
          >
            Max hours played
          </Label>
          <Input
            id="backlog-max-hours"
            type="number"
            min={0}
            step="1"
            placeholder="Any"
            value={value.maxPlaytimeHours}
            onChange={(event) =>
              onChange({ ...value, maxPlaytimeHours: event.target.value })
            }
            className="h-9"
          />
        </div>

        {showAdvanced && (
          <div className="grid gap-3 border-t border-border/60 pt-3 sm:col-span-2 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label
                htmlFor="backlog-unplayed"
                className="text-xs text-muted-foreground"
              >
                Unplayed if under (minutes)
              </Label>
              <Input
                id="backlog-unplayed"
                type="number"
                min={0}
                value={value.unplayedThresholdMinutes}
                onChange={(event) =>
                  onChange({
                    ...value,
                    unplayedThresholdMinutes: Number(event.target.value) || 0,
                  })
                }
                className="h-9"
              />
            </div>
            <div className="space-y-1.5">
              <Label
                htmlFor="backlog-abandoned"
                className="text-xs text-muted-foreground"
              >
                Abandoned after (days)
              </Label>
              <Input
                id="backlog-abandoned"
                type="number"
                min={1}
                value={value.abandonedAfterDays}
                onChange={(event) =>
                  onChange({
                    ...value,
                    abandonedAfterDays: Math.max(
                      1,
                      Number(event.target.value) || 1,
                    ),
                  })
                }
                className="h-9"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
