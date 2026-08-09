import {
  BookOpen,
  Clock3,
  Gamepad2,
  Library,
  Sparkles,
  Trophy,
} from "lucide-react";

import { toPublicCard, type GamingPersonality } from "@/lib/personality";
import { getArchetypeById } from "@/lib/personality/archetypes";
import { PersonalityShareCard } from "@/components/personality/personality-card";
import { PersonalityShareControls } from "@/components/personality/share-controls";
import { TraitBars } from "@/components/personality/trait-bars";
import { Badge } from "@/components/ui/badge";

export function PersonalityProfile({
  personality,
  previousName,
  sharingEnabled,
  shareUrl,
}: {
  personality: GamingPersonality;
  previousName: string | null;
  sharingEnabled: boolean;
  shareUrl: string | null;
}) {
  const primary = personality.primary.archetype;
  const secondary = personality.secondary?.archetype ?? null;
  const previous = personality.previousPrimaryId
    ? getArchetypeById(personality.previousPrimaryId)
    : null;
  const lowData = personality.confidenceLabel === "Low";
  const libraryOnly = personality.basis === "library";

  return (
    <div className="animate-rise space-y-6">
      <header className="space-y-3">
        <p className="text-sm font-medium tracking-wide text-primary/90">
          Your gaming personality
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="secondary">
            {personality.confidenceLabel} confidence
          </Badge>
          <Badge variant="outline">
            {libraryOnly
              ? "Based on your library"
              : personality.basis === "behavior"
                ? "Based on your gaming behavior"
                : "Based on library + behavior"}
          </Badge>
        </div>
      </header>

      {lowData && (
        <div className="rounded-2xl border border-border/80 bg-secondary/25 px-5 py-4">
          <h2 className="font-display text-xl">
            Your personality is still loading…
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            We&apos;ve imported your library, but we need to see what you
            actually play before we can really figure you out. Below is a{" "}
            <span className="text-foreground">current impression</span>
            {libraryOnly ? " based mainly on ownership" : ""}.
          </p>
        </div>
      )}

      <section className="overflow-hidden rounded-2xl border border-border/80 bg-card/80">
        <div className="border-b border-border/60 px-5 py-6 md:px-8 md:py-8">
          <p className="text-4xl" aria-hidden>
            {primary.emoji}
          </p>
          <h1 className="font-display mt-3 text-3xl md:text-4xl">
            {primary.name}
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed text-muted-foreground">
            {primary.tagline}
          </p>
          {secondary && (
            <p className="mt-4 text-sm text-muted-foreground">
              Secondary vibe:{" "}
              <span className="text-foreground">
                {secondary.emoji} {secondary.name}
              </span>
            </p>
          )}
        </div>

        <div className="grid gap-6 px-5 py-6 md:grid-cols-2 md:px-8">
          <div className="space-y-3">
            <h2 className="text-sm font-medium text-foreground/90">
              What defines you
            </h2>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {primary.defining}
            </p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {primary.description}
            </p>
          </div>
          <div className="space-y-3">
            <h2 className="text-sm font-medium text-foreground/90">
              Your traits
            </h2>
            <TraitBars traits={personality.traits} />
          </div>
        </div>
      </section>

      {personality.evolving && previous && (
        <section className="rounded-2xl border border-border/80 bg-card/70 p-5 md:p-6">
          <h2 className="font-display text-xl">Your personality is evolving</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-border/70 bg-secondary/20 px-4 py-3">
              <p className="text-xs text-muted-foreground">Now</p>
              <p className="mt-1 font-medium">
                {primary.emoji} {primary.name}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-primary/85"
                  style={{
                    width: `${Math.round(personality.primary.score * 100)}%`,
                  }}
                />
              </div>
            </div>
            <div className="rounded-xl border border-border/70 bg-secondary/10 px-4 py-3">
              <p className="text-xs text-muted-foreground">Previously</p>
              <p className="mt-1 font-medium">
                {previous.emoji} {previousName ?? previous.name}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                <div className="h-full w-3/5 rounded-full bg-muted-foreground/40" />
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="rounded-2xl border border-border/80 bg-card/70 p-5 md:p-6">
        <h2 className="font-display mb-4 text-xl">Your gaming habits</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Habit
            icon={Gamepad2}
            label="Games played"
            value={String(personality.habits.gamesPlayed)}
          />
          <Habit
            icon={Clock3}
            label="Hours played"
            value={String(personality.habits.hoursPlayed)}
          />
          <Habit
            icon={Trophy}
            label="Games completed"
            value={String(personality.habits.gamesCompleted)}
          />
          <Habit
            icon={Library}
            label="Backlog"
            value={String(personality.habits.backlog)}
          />
          <Habit
            icon={BookOpen}
            label="Most played genre"
            value={personality.habits.mostPlayedGenre ?? "—"}
          />
          <Habit
            icon={Sparkles}
            label="Favorite style"
            value={personality.habits.favoriteStyle ?? "—"}
          />
          <Habit
            icon={Clock3}
            label="Average session"
            value={personality.habits.averageSessionLabel}
          />
          <Habit
            icon={Library}
            label="Games owned"
            value={String(personality.habits.gamesOwned)}
          />
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <PersonalityShareControls
          sharingEnabled={sharingEnabled}
          shareUrl={shareUrl}
        />
        <PersonalityShareCard card={toPublicCard(personality)} />
      </div>
    </div>
  );
}

function Habit({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Gamepad2;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-border/60 bg-secondary/15 px-3.5 py-3">
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <Icon className="size-3.5 text-primary" />
        {label}
      </div>
      <p className="mt-1.5 truncate text-sm font-medium">{value}</p>
    </div>
  );
}
