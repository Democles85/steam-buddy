import type { PublicPersonalityCard } from "@/lib/personality";
import { APP_NAME } from "@/lib/brand";
import { BrandMark } from "@/components/brand/logo";

export function PersonalityShareCard({
  card,
  compact = false,
}: {
  card: PublicPersonalityCard;
  compact?: boolean;
}) {
  return (
    <div
      className={
        compact
          ? "overflow-hidden rounded-2xl border border-border bg-card p-5"
          : "overflow-hidden rounded-2xl border border-border bg-[linear-gradient(160deg,#151b22_0%,#10151b_55%,#18222c_100%)] p-6 shadow-[inset_0_1px_0_rgba(255,255,255,0.04)]"
      }
    >
      <div className="mb-5 flex items-center gap-2 text-sm text-muted-foreground">
        <BrandMark className="size-5" />
        <span className="font-display tracking-tight text-foreground">
          {APP_NAME}
        </span>
      </div>

      <p className="text-3xl" aria-hidden>
        {card.primaryEmoji}
      </p>
      <h2 className="font-display mt-2 text-2xl md:text-3xl">
        {card.primaryName}
      </h2>
      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
        {card.tagline}
      </p>

      <div className="mt-5 space-y-2.5 border-t border-border/70 pt-4">
        {card.topTraits.map((trait) => (
          <div
            key={trait.label}
            className="flex items-center justify-between gap-3 text-sm"
          >
            <span>{trait.label}</span>
            <span className="tabular-nums text-muted-foreground">
              {trait.percent}%
            </span>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span>{card.hoursPlayed} hours played</span>
        <span>{card.gamesPlayed} games played</span>
        <span>{card.confidenceLabel} confidence</span>
      </div>
    </div>
  );
}
