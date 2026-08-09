"use client";

import type { LucideIcon } from "lucide-react";
import {
  Clock3,
  Dices,
  Flame,
  Gamepad2,
  LoaderCircle,
  Sparkles,
  Swords,
  Users,
  BookOpen,
  Coffee,
  Shuffle,
} from "lucide-react";
import { useState, useTransition } from "react";

import {
  generateRecommendationsAction,
  type RecommendationDto,
} from "@/lib/actions/recommendations";
import { GENRE_OPTIONS } from "@/lib/preferences/schema";
import { RecommendationCard } from "@/components/games/recommendation-card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

const MOODS = [
  { value: "relaxing", label: "Something relaxing", icon: Coffee },
  { value: "challenging", label: "Something challenging", icon: Swords },
  { value: "story", label: "Something story-driven", icon: BookOpen },
  { value: "addictive", label: "Something addictive", icon: Flame },
  { value: "any", label: "I don't care", icon: Shuffle },
] as const;

const SESSIONS = [
  { value: "under_30", label: "Under 30 minutes", icon: Clock3 },
  { value: "30_60", label: "30–60 minutes", icon: Clock3 },
  { value: "60_120", label: "1–2 hours", icon: Clock3 },
  { value: "over_120", label: "2+ hours", icon: Clock3 },
  { value: "any", label: "No preference", icon: Shuffle },
] as const;

const MULTIPLAYER = [
  { value: "single", label: "Single-player", icon: Gamepad2 },
  { value: "multi", label: "Multiplayer", icon: Users },
  { value: "either", label: "Either", icon: Shuffle },
] as const;

function OptionGroup<T extends string>({
  label,
  icon: LegendIcon,
  options,
  value,
  onChange,
}: {
  label: string;
  icon: LucideIcon;
  options: ReadonlyArray<{ value: T; label: string; icon: LucideIcon }>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="space-y-3">
      <legend className="font-display flex items-center gap-2 text-lg">
        <LegendIcon className="size-4 text-primary" />
        {label}
      </legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map((option) => {
          const selected = value === option.value;
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm transition ${
                selected
                  ? "border-primary bg-primary/15 text-foreground"
                  : "border-border bg-secondary/40 text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              <Icon className="size-4 shrink-0" />
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

export function Questionnaire() {
  const [mood, setMood] = useState<(typeof MOODS)[number]["value"]>("any");
  const [sessionLength, setSessionLength] =
    useState<(typeof SESSIONS)[number]["value"]>("any");
  const [multiplayer, setMultiplayer] =
    useState<(typeof MULTIPLAYER)[number]["value"]>("either");
  const [genres, setGenres] = useState<string[]>([]);
  const [surpriseMe, setSurpriseMe] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<RecommendationDto[] | null>(null);
  const [sessionExcluded, setSessionExcluded] = useState<string[]>([]);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function toggleGenre(genre: string) {
    setGenres((current) =>
      current.includes(genre)
        ? current.filter((item) => item !== genre)
        : [...current, genre],
    );
  }

  function onSubmit() {
    setError(null);
    setStatusNote(null);
    setSessionExcluded([]);
    startTransition(async () => {
      const response = await generateRecommendationsAction({
        mood,
        sessionLength,
        multiplayer,
        genres: surpriseMe ? [] : genres,
        surpriseMe,
      });
      if (!response.ok) {
        setResults(null);
        setError(response.message);
        return;
      }
      setResults(response.recommendations);
    });
  }

  return (
    <div className="space-y-8">
      <div className="animate-rise space-y-6 rounded-xl border border-border bg-card/80 p-5 md:p-6">
        <OptionGroup
          label="What do you want to play?"
          icon={Sparkles}
          options={MOODS}
          value={mood}
          onChange={setMood}
        />
        <OptionGroup
          label="How much time do you have?"
          icon={Clock3}
          options={SESSIONS}
          value={sessionLength}
          onChange={setSessionLength}
        />
        <OptionGroup
          label="What type of experience?"
          icon={Users}
          options={MULTIPLAYER}
          value={multiplayer}
          onChange={setMultiplayer}
        />

        <fieldset className="space-y-3">
          <legend className="font-display flex items-center gap-2 text-lg">
            <Dices className="size-4 text-primary" />
            Genre
          </legend>
          <div className="flex items-center gap-2">
            <Checkbox
              id="surprise"
              checked={surpriseMe}
              onCheckedChange={(checked) => setSurpriseMe(Boolean(checked))}
            />
            <Label htmlFor="surprise" className="inline-flex items-center gap-1.5">
              <Shuffle className="size-3.5" />
              Surprise me
            </Label>
          </div>
          {!surpriseMe && (
            <div className="flex flex-wrap gap-2">
              {GENRE_OPTIONS.map((genre) => {
                const selected = genres.includes(genre.value);
                return (
                  <button
                    key={genre.value}
                    type="button"
                    onClick={() => toggleGenre(genre.value)}
                    className={`rounded-full border px-3 py-1.5 text-sm transition ${
                      selected
                        ? "border-primary bg-primary/15"
                        : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {genre.label}
                  </button>
                );
              })}
            </div>
          )}
        </fieldset>

        <Button size="lg" disabled={pending} onClick={onSubmit}>
          {pending ? <LoaderCircle className="animate-spin" /> : <Sparkles />}
          {pending ? "Picking games…" : "What should I play?"}
        </Button>
        {error && <p className="text-sm text-destructive">{error}</p>}
      </div>

      {results && (
        <section className="space-y-4">
          <h2 className="font-display flex items-center gap-2 text-2xl">
            <Sparkles className="size-5 text-primary" />
            Your picks
          </h2>
          {statusNote && (
            <p className="rounded-lg border border-border bg-card/70 px-3 py-2 text-sm text-muted-foreground">
              {statusNote}
            </p>
          )}
          <div className="space-y-3">
            {results.map((rec, index) => (
              <RecommendationCard
                key={rec.historyId || rec.gameId}
                featured={index === 0}
                recommendation={rec}
                initialAction={rec.action}
                excludeGameIds={sessionExcluded}
                onActionChange={(action) => {
                  setResults((current) =>
                    current
                      ? current.map((item) =>
                          item.historyId === rec.historyId
                            ? { ...item, action }
                            : item,
                        )
                      : current,
                  );
                }}
                onReplaced={({ rejectedGameId, recommendation, message, insight }) => {
                  setSessionExcluded((current) =>
                    current.includes(rejectedGameId)
                      ? current
                      : [...current, rejectedGameId],
                  );
                  setStatusNote(
                    insight ? `${message} ${insight}` : message,
                  );
                  setResults((current) => {
                    if (!current) return current;
                    const without = current.filter(
                      (item) => item.gameId !== rejectedGameId,
                    );
                    if (!recommendation) return without;
                    if (without.some((item) => item.gameId === recommendation.gameId)) {
                      return without;
                    }
                    return [...without, recommendation];
                  });
                }}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
