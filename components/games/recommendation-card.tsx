"use client";

import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  MoreHorizontal,
  Play,
  Gamepad2,
  ThumbsDown,
  Trophy,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";

import { markBacklogGameStatusAction } from "@/lib/actions/backlog";
import { submitRecommendationFeedbackAction } from "@/lib/actions/feedback";
import {
  updateRecommendationAction,
  type RecommendationDto,
} from "@/lib/actions/recommendations";
import type { RecommendationFeedbackType } from "@/lib/recommendations/feedback/types";
import type { RecommendationExplanation } from "@/lib/recommendations/types";
import { cn, formatPlaytime } from "@/lib/utils";
import { GameCover } from "@/components/games/game-cover";
import { NotThisMenu } from "@/components/games/not-this-menu";
import { RecommendationExplanationSection } from "@/components/games/recommendation-explanation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export type RecommendationCardData = {
  historyId: string;
  gameId?: string;
  name: string;
  steamAppId: number;
  coverUrl: string | null;
  genres: string[];
  rating: number | null;
  playtimeMinutes: number;
  score: number;
  explanation: RecommendationExplanation;
  action?: "shown" | "saved" | "dismissed" | "played";
};

type CardAction = "shown" | "saved" | "dismissed" | "played";

export function RecommendationCard({
  recommendation,
  featured = false,
  initialAction = "shown",
  excludeGameIds = [],
  onActionChange,
  onReplaced,
}: {
  recommendation: RecommendationCardData;
  featured?: boolean;
  initialAction?: CardAction;
  excludeGameIds?: string[];
  onActionChange?: (action: CardAction) => void;
  onReplaced?: (result: {
    rejectedGameId: string;
    recommendation: RecommendationDto | null;
    message: string;
    insight: string | null;
  }) => void;
}) {
  const router = useRouter();
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);
  const [pending, startTransition] = useTransition();
  const resetKey = `${recommendation.historyId}:${recommendation.action ?? initialAction}`;
  const [trackedKey, setTrackedKey] = useState(resetKey);
  const [action, setAction] = useState<CardAction>(
    recommendation.action ?? initialAction,
  );
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showNotThis, setShowNotThis] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isSaved = action === "saved";
  const isHidden = action === "dismissed";

  if (trackedKey !== resetKey) {
    setTrackedKey(resetKey);
    setAction(recommendation.action ?? initialAction);
    setFeedback(null);
    setShowNotThis(false);
    setCompleted(false);
    setMenuOpen(false);
  }

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (!menuRef.current?.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setMenuOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  function act(next: "saved" | "played") {
    if (!recommendation.historyId) {
      setFeedback("Could not update recommendation. Try generating picks again.");
      return;
    }

    startTransition(async () => {
      const result = await updateRecommendationAction({
        historyId: recommendation.historyId,
        action: next,
      });
      if (!result.ok) {
        setFeedback(result.message ?? "Could not update recommendation.");
        return;
      }

      setAction(next);
      onActionChange?.(next);

      if (next === "saved") {
        setFeedback("Saved — find it under Saved in the nav.");
      } else {
        setFeedback(null);
        window.location.href = `steam://run/${recommendation.steamAppId}`;
      }
    });
  }

  function submitFeedback(
    input: {
      feedbackType: RecommendationFeedbackType;
      note?: string;
    },
    successMessage?: string,
  ) {
    if (!recommendation.historyId) {
      setFeedback("Could not update recommendation. Try generating picks again.");
      return;
    }

    startTransition(async () => {
      const result = await submitRecommendationFeedbackAction({
        recommendationId: recommendation.historyId,
        feedbackType: input.feedbackType,
        note: input.note,
        excludeGameIds,
      });

      if (!result.ok) {
        setFeedback(result.message);
        return;
      }

      const rejectedGameId =
        recommendation.gameId ?? recommendation.historyId;
      setShowNotThis(false);
      setMenuOpen(false);

      if (input.feedbackType === "COMPLETED") {
        setCompleted(true);
      }

      setFeedback(
        successMessage ??
          (result.insight
            ? `${result.message} ${result.insight}`
            : result.message),
      );

      if (onReplaced) {
        onReplaced({
          rejectedGameId,
          recommendation: result.recommendation,
          message: result.message,
          insight: result.insight,
        });
      } else {
        router.refresh();
      }
    });
  }

  return (
    <article className="animate-rise overflow-hidden rounded-xl border border-border/70 bg-card shadow-sm shadow-black/20">
      <div className="grid md:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
        <div className="relative aspect-[3/4] overflow-hidden bg-muted md:aspect-auto md:min-h-[280px]">
          <GameCover
            name={recommendation.name}
            steamAppId={recommendation.steamAppId}
            coverUrl={recommendation.coverUrl}
            quality="hero"
            className="absolute inset-0 size-full object-cover"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent md:bg-gradient-to-r md:from-transparent md:via-transparent md:to-black/40"
            aria-hidden
          />
          <div className="absolute inset-x-0 bottom-0 space-y-2 p-4 md:hidden">
            <h3 className="font-display text-xl leading-tight text-white drop-shadow">
              {recommendation.name}
            </h3>
            <p className="text-xs text-white/75">
              {formatPlaytime(recommendation.playtimeMinutes)}
              {recommendation.genres[0] ? ` · ${recommendation.genres[0]}` : ""}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between gap-4 p-4 md:p-5">
          <div className="space-y-3">
            <div className="hidden md:block">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-display text-2xl leading-tight">
                  {recommendation.name}
                </h3>
                {featured && <Badge variant="outline">Top pick</Badge>}
                <Badge variant="secondary">
                  Score {recommendation.score.toFixed(0)}
                </Badge>
                {isSaved && <Badge>Saved</Badge>}
                {isHidden && <Badge variant="outline">Hidden</Badge>}
                {completed && <Badge>Completed</Badge>}
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {recommendation.genres.slice(0, 3).map((genre) => (
                  <Badge key={genre} variant="outline">
                    {genre}
                  </Badge>
                ))}
                {recommendation.rating != null && (
                  <Badge variant="outline">
                    Rating {recommendation.rating.toFixed(0)}
                  </Badge>
                )}
                <Badge variant="outline">
                  {formatPlaytime(recommendation.playtimeMinutes)}
                </Badge>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 md:hidden">
              {featured && <Badge variant="outline">Top pick</Badge>}
              <Badge variant="secondary">
                Score {recommendation.score.toFixed(0)}
              </Badge>
              {isSaved && <Badge>Saved</Badge>}
              {completed && <Badge>Completed</Badge>}
            </div>

            <p className="text-sm leading-relaxed text-muted-foreground">
              {recommendation.explanation.summary}
            </p>
          </div>

          {!showNotThis && (
            <div className="flex flex-wrap items-center gap-2">
              <Button disabled={pending} onClick={() => act("played")}>
                <Play className="fill-current" />
                Play
              </Button>
              <Button
                disabled={pending || isSaved}
                variant="secondary"
                onClick={() => act("saved")}
              >
                {isSaved ? <BookmarkCheck /> : <Bookmark />}
                {isSaved ? "Saved" : "Save"}
              </Button>

              <div ref={menuRef} className="relative">
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  disabled={pending}
                  aria-label="More actions"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-controls={menuId}
                  onClick={() => setMenuOpen((value) => !value)}
                >
                  <MoreHorizontal />
                </Button>
                {menuOpen && (
                  <div
                    id={menuId}
                    role="menu"
                    className="absolute bottom-full left-0 z-20 mb-1.5 w-48 overflow-hidden rounded-lg border border-border bg-card py-1 shadow-xl shadow-black/40 sm:top-full sm:bottom-auto sm:mt-1.5 sm:mb-0"
                  >
                    {completed ? (
                      <button
                        type="button"
                        role="menuitem"
                        disabled={pending || !recommendation.gameId}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-secondary/70 disabled:opacity-50"
                        onClick={() => {
                          if (!recommendation.gameId) return;
                          setMenuOpen(false);
                          startTransition(async () => {
                            const result = await markBacklogGameStatusAction({
                              gameId: recommendation.gameId!,
                              status: "PLAYING",
                            });
                            if (!result.ok) {
                              setFeedback(
                                result.message ?? "Could not undo completed.",
                              );
                              return;
                            }
                            setCompleted(false);
                            setFeedback("Got it — still playing. It can show up in picks again.");
                          });
                        }}
                      >
                        <Gamepad2 className="size-3.5 text-muted-foreground" />
                        Still playing
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="menuitem"
                        disabled={pending}
                        className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-secondary/70 disabled:opacity-50"
                        onClick={() =>
                          submitFeedback(
                            { feedbackType: "COMPLETED" },
                            "Marked as completed — nice one.",
                          )
                        }
                      >
                        <Trophy className="size-3.5 text-primary" />
                        Mark completed
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      disabled={pending || isHidden}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-secondary/70 disabled:opacity-50"
                      onClick={() => {
                        setMenuOpen(false);
                        setShowNotThis(true);
                      }}
                    >
                      <ThumbsDown className="size-3.5 text-muted-foreground" />
                      Not this
                    </button>
                    <a
                      role="menuitem"
                      href={`https://store.steampowered.com/app/${recommendation.steamAppId}`}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-secondary/70"
                      onClick={() => setMenuOpen(false)}
                    >
                      <ExternalLink className="size-3.5 text-muted-foreground" />
                      Steam page
                    </a>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {showNotThis && (
        <div className="border-t border-border/70 px-4 py-3 md:px-5">
          <NotThisMenu
            pending={pending}
            onCancel={() => setShowNotThis(false)}
            onSubmit={(input) => submitFeedback(input)}
          />
        </div>
      )}

      <div
        className={cn(
          "border-t border-border/70 px-4 py-3 md:px-5",
          featured && "bg-secondary/15",
        )}
      >
        <RecommendationExplanationSection
          explanation={recommendation.explanation}
        />
      </div>

      {feedback && (
        <p className="border-t border-border/70 px-4 py-3 text-sm text-muted-foreground md:px-5">
          {feedback}{" "}
          {isSaved && (
            <Link
              href="/saved"
              className="text-primary underline-offset-4 hover:underline"
            >
              Open Saved
            </Link>
          )}
        </p>
      )}
    </article>
  );
}
