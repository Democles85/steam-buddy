"use client";

import {
  BookOpen,
  ChevronDown,
  Clock,
  Gamepad2,
  HelpCircle,
  Layers,
  Sparkles,
  Star,
  Timer,
  Users,
} from "lucide-react";
import { useId, useState } from "react";

import { explanationConfig } from "@/lib/recommendations/explanation-config";
import type {
  RecommendationExplanation,
  RecommendationReason,
  RecommendationReasonType,
} from "@/lib/recommendations/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const REASON_ICONS: Record<RecommendationReasonType, typeof Gamepad2> = {
  GENRE_MATCH: Gamepad2,
  TAG_MATCH: Layers,
  MOOD_MATCH: BookOpen,
  SESSION_LENGTH: Timer,
  MULTIPLAYER_MATCH: Users,
  NOT_RECENTLY_PLAYED: Clock,
  LOW_PLAYTIME: HelpCircle,
  HIGH_RATING: Star,
  BACKLOG: Sparkles,
  OTHER: Sparkles,
};

function ReasonItem({ reason }: { reason: RecommendationReason }) {
  const Icon = REASON_ICONS[reason.type] ?? Sparkles;
  return (
    <li className="flex gap-2.5 rounded-md bg-background/40 px-2.5 py-2">
      <Icon className="mt-0.5 size-3.5 shrink-0 text-primary" aria-hidden />
      <div className="min-w-0">
        <p className="text-sm font-medium leading-snug">{reason.title}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {reason.description}
        </p>
      </div>
    </li>
  );
}

export function RecommendationExplanationSection({
  explanation,
  defaultVisible = explanationConfig.defaultVisibleReasons,
}: {
  explanation: RecommendationExplanation;
  defaultVisible?: number;
}) {
  const panelId = useId();
  const [expanded, setExpanded] = useState(false);
  const reasons = explanation.reasons;
  const visibleCount = Math.max(1, defaultVisible);
  const primary = reasons.slice(0, visibleCount);
  const extra = reasons.slice(visibleCount);

  if (reasons.length === 0) {
    return (
      <p className="text-sm leading-relaxed text-muted-foreground">
        {explanation.summary}
      </p>
    );
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
          Why we picked this
        </p>
        {extra.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-7 gap-1 px-2 text-xs text-muted-foreground"
            aria-expanded={expanded}
            aria-controls={panelId}
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? "Show less" : `${extra.length} more`}
            <ChevronDown
              className={cn(
                "size-3.5 transition-transform duration-200",
                expanded && "rotate-180",
              )}
            />
          </Button>
        )}
      </div>

      <ul className="grid gap-2 sm:grid-cols-2">
        {primary.map((reason) => (
          <ReasonItem key={reason.type} reason={reason} />
        ))}
      </ul>

      {extra.length > 0 && (
        <div
          id={panelId}
          className="grid transition-[grid-template-rows] duration-200 ease-out"
          style={{ gridTemplateRows: expanded ? "1fr" : "0fr" }}
        >
          <div className="overflow-hidden">
            <ul className="grid gap-2 pt-2 sm:grid-cols-2">
              {extra.map((reason) => (
                <ReasonItem key={reason.type} reason={reason} />
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
