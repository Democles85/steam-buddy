"use client";

import { useMemo, useState } from "react";

import {
  getCoverCandidates,
  type CoverQuality,
} from "@/lib/games/cover";
import { cn } from "@/lib/utils";

export function GameCover({
  name,
  steamAppId,
  coverUrl,
  quality = "hero",
  className,
}: {
  name: string;
  steamAppId: number;
  coverUrl?: string | null;
  quality?: CoverQuality;
  className?: string;
}) {
  const candidates = useMemo(
    () => getCoverCandidates(steamAppId, coverUrl, quality),
    [steamAppId, coverUrl, quality],
  );
  const sourceKey = `${steamAppId}:${coverUrl ?? ""}:${quality}`;
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const [trackedKey, setTrackedKey] = useState(sourceKey);

  if (trackedKey !== sourceKey) {
    setTrackedKey(sourceKey);
    setIndex(0);
    setLoaded(false);
  }

  const src = candidates[index] ?? null;

  if (!src) {
    return (
      <div
        className={cn(
          "flex h-full w-full items-center justify-center bg-muted text-xs text-muted-foreground",
          className,
        )}
      >
        No cover
      </div>
    );
  }

  return (
    <div className={cn("relative h-full w-full overflow-hidden bg-muted", className)}>
      {!loaded && (
        <div
          aria-hidden
          className="cover-shimmer absolute inset-0"
        />
      )}
      {/* Native img lets us chain Steam artwork fallbacks reliably. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={src}
        src={src}
        alt={name}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-300",
          loaded ? "opacity-100" : "opacity-0",
        )}
        loading={quality === "hero" ? "eager" : "lazy"}
        decoding="async"
        ref={(node) => {
          // Cached images can finish before onLoad is attached.
          if (node?.complete && node.naturalWidth > 0) {
            queueMicrotask(() => setLoaded(true));
          }
        }}
        onLoad={() => setLoaded(true)}
        onError={() => {
          setLoaded(false);
          setIndex((current) => current + 1);
        }}
      />
    </div>
  );
}
