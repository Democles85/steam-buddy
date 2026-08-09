"use client";

import { useState } from "react";

import { FEEDBACK_OPTIONS } from "@/lib/recommendations/feedback/config";
import type { RecommendationFeedbackType } from "@/lib/recommendations/feedback/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function NotThisMenu({
  pending,
  onCancel,
  onSubmit,
}: {
  pending: boolean;
  onCancel: () => void;
  onSubmit: (input: {
    feedbackType: RecommendationFeedbackType;
    note?: string;
  }) => void;
}) {
  const [selected, setSelected] = useState<RecommendationFeedbackType | null>(
    null,
  );
  const [note, setNote] = useState("");
  const needsNote = selected === "OTHER";

  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium">Why skip this?</p>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          disabled={pending}
          onClick={onCancel}
        >
          Dismiss
        </Button>
      </div>

      <div className="grid gap-1.5 sm:grid-cols-2">
        {FEEDBACK_OPTIONS.map((option) => {
          const active = selected === option.type;
          return (
            <button
              key={option.type}
              type="button"
              disabled={pending}
              onClick={() => setSelected(option.type)}
              className={`rounded-md border px-2.5 py-2 text-left text-xs transition ${
                active
                  ? "border-primary bg-primary/15 text-foreground"
                  : "border-border bg-background/50 text-muted-foreground hover:border-primary/40 hover:text-foreground"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {needsNote && (
        <Input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="Anything else?"
          maxLength={500}
          disabled={pending}
        />
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          disabled={pending || !selected || (needsNote && !note.trim())}
          onClick={() => {
            if (!selected) return;
            onSubmit({
              feedbackType: selected,
              note: needsNote ? note.trim() : undefined,
            });
          }}
        >
          {pending ? "Updating…" : "Submit"}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={pending}
          onClick={onCancel}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
