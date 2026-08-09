import type { TraitScore } from "@/lib/personality";

export function TraitBars({ traits }: { traits: TraitScore[] }) {
  return (
    <div className="space-y-3">
      {traits.map((trait) => (
        <div key={trait.trait} className="space-y-1.5">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="font-medium">{trait.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {trait.percent}%
            </span>
          </div>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary/85 transition-[width] duration-300"
              style={{ width: `${Math.max(4, trait.percent)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
