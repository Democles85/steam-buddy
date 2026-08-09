import { cn } from "@/lib/utils";

export function PreferenceMeter({
  label,
  percent,
  hint,
}: {
  label: string;
  percent: number | null;
  hint?: string;
}) {
  const learned = percent != null;
  const width = learned ? Math.max(6, Math.min(100, percent)) : 0;

  return (
    <div
      className={cn(
        "rounded-xl border px-3.5 py-3 transition",
        learned
          ? "border-border/80 bg-secondary/25"
          : "border-border/50 bg-transparent",
      )}
    >
      <div className="mb-2.5 flex items-baseline justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{label}</p>
          {hint && (
            <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>
          )}
        </div>
        <p
          className={cn(
            "shrink-0 text-xs tabular-nums",
            learned ? "text-foreground/80" : "text-muted-foreground/80",
          )}
        >
          {learned ? `${percent}%` : "—"}
        </p>
      </div>

      <div className="h-1.5 overflow-hidden rounded-full bg-muted/80">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-300",
            learned ? "bg-primary/85" : "bg-transparent",
          )}
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  );
}
