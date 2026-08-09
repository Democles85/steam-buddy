import type { BacklogBreakdownSlice } from "@/lib/backlog/types";
import { cn } from "@/lib/utils";

const BAR_TONES: Record<string, string> = {
  UNPLAYED: "bg-primary/80",
  STARTED: "bg-sky-500/70",
  ABANDONED: "bg-amber-500/70",
  COMPLETED: "bg-emerald-500/70",
  NOT_INTERESTED: "bg-muted-foreground/40",
};

export function BreakdownBars({ slices }: { slices: BacklogBreakdownSlice[] }) {
  return (
    <div className="space-y-3" role="list" aria-label="Library breakdown">
      {slices.map((slice) => (
        <div key={slice.id} role="listitem" className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="text-foreground/90">{slice.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {slice.count.toLocaleString()} · {slice.percentage}%
            </span>
          </div>
          <div
            className="h-2 overflow-hidden rounded-full bg-secondary"
            aria-hidden
          >
            <div
              className={cn(
                "h-full rounded-full transition-[width]",
                BAR_TONES[slice.id] ?? "bg-primary/60",
              )}
              style={{ width: `${Math.min(100, slice.percentage)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
