"use client";

import { Info, RotateCcw, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  resetLearnedPreferencesAction,
  type LearnedPreferenceView,
} from "@/lib/actions/feedback";
import { PreferenceMeter } from "@/components/settings/preference-meter";
import { SettingsSection } from "@/components/settings/settings-section";
import { Button } from "@/components/ui/button";

export function LearnedPreferencesPanel({
  preferences,
  difficultyPercent,
  sessionLengthPercent,
  multiplayerPercent,
  insight,
  hasAnySignals,
  hasResettableSignals,
}: {
  preferences: LearnedPreferenceView[];
  difficultyPercent: number | null;
  sessionLengthPercent: number | null;
  multiplayerPercent: number | null;
  insight: string | null;
  hasAnySignals: boolean;
  hasResettableSignals: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  function reset() {
    startTransition(async () => {
      const result = await resetLearnedPreferencesAction();
      if (!result.ok) {
        setMessage(result.message ?? "Could not reset.");
        return;
      }
      setMessage("Learned preferences were reset.");
      router.refresh();
    });
  }

  return (
    <SettingsSection
      title="Learning"
      description="Taste meters built from your questionnaire, library playtime, completed games, saved picks, and Not this feedback. Reset clears inferred feedback only — completions and questionnaire answers stay."
      icon={Sparkles}
      footer={
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Reset clears inferred feedback signals. Explicit hides, completed
            games, and questionnaire answers stay put and still shape these
            meters.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {message && (
              <p className="text-sm text-muted-foreground">{message}</p>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending || !hasResettableSignals}
              onClick={reset}
            >
              <RotateCcw />
              Reset learned preferences
            </Button>
          </div>
        </div>
      }
    >
      {insight ? (
        <div className="flex gap-3 rounded-xl border border-primary/20 bg-primary/8 px-4 py-3">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" />
          <p className="text-sm leading-relaxed text-foreground/90">{insight}</p>
        </div>
      ) : !hasAnySignals ? (
        <div className="flex gap-3 rounded-xl border border-border/70 bg-secondary/20 px-4 py-3">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <p className="text-sm leading-relaxed text-muted-foreground">
            Nothing to show yet. Answer the recommend questionnaire,{" "}
            <span className="text-foreground">Mark completed</span> on finished
            games, save picks you like, or use{" "}
            <span className="text-foreground">Not this</span> — these meters
            fill from all of that.
          </p>
        </div>
      ) : null}

      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h3 className="text-sm font-medium text-foreground/90">Genres</h3>
          <p className="text-xs text-muted-foreground">
            Higher = more affinity
          </p>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {preferences.map((item) => (
            <PreferenceMeter
              key={item.key}
              label={item.label}
              percent={item.percent}
            />
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <h3 className="text-sm font-medium text-foreground/90">Play style</h3>
          <p className="text-xs text-muted-foreground">
            From mood, session prefs, feedback, and play history
          </p>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          <PreferenceMeter
            label="Difficulty comfort"
            percent={difficultyPercent}
            hint="Challenging mood raises this; too-difficult feedback lowers it"
          />
          <PreferenceMeter
            label="Longer sessions"
            percent={sessionLengthPercent}
            hint="Long session prefs and playtime raise this; too-long feedback lowers it"
          />
          <PreferenceMeter
            label="Multiplayer lean"
            percent={multiplayerPercent}
            hint="From your multiplayer preference and what you actually play"
          />
        </div>
      </div>
    </SettingsSection>
  );
}
