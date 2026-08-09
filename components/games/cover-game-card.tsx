"use client";

import { Check, MoreHorizontal, Play, Trophy, type LucideIcon } from "lucide-react";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { cn } from "@/lib/utils";
import { GameCover } from "@/components/games/game-cover";

export type CoverGameCardMenuItem = {
  id: string;
  label: string;
  icon?: LucideIcon;
  disabled?: boolean;
  href?: string;
  onSelect?: () => void;
};

export function CoverGameCard({
  name,
  steamAppId,
  coverUrl,
  subtitle,
  badge,
  primaryLabel = "Play",
  onPrimary,
  menuItems = [],
  pending = false,
  completed = false,
  statusLabel,
  className,
  footer,
}: {
  name: string;
  steamAppId: number;
  coverUrl?: string | null;
  subtitle?: ReactNode;
  badge?: ReactNode;
  primaryLabel?: string;
  onPrimary?: () => void;
  menuItems?: CoverGameCardMenuItem[];
  pending?: boolean;
  /** Keeps cover art; adds a cleared/achievement treatment. */
  completed?: boolean;
  /** Replaces the card with a status tile (e.g. after dismissing). */
  statusLabel?: string | null;
  className?: string;
  footer?: ReactNode;
}) {
  const menuId = useId();
  const rootRef = useRef<HTMLElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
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

  if (statusLabel) {
    return (
      <article
        className={cn(
          "flex aspect-[3/4] items-center justify-center rounded-xl border border-border/50 bg-card/40 px-4 text-center text-sm text-muted-foreground",
          className,
        )}
      >
        <span className="inline-flex items-center gap-1.5">
          <Check className="size-3.5 text-primary" />
          {statusLabel}
        </span>
      </article>
    );
  }

  const showMenu = menuItems.length > 0;

  return (
    <article
      ref={rootRef}
      className={cn(
        "group relative overflow-hidden rounded-xl border bg-card shadow-sm shadow-black/20 transition hover:shadow-md hover:shadow-black/30",
        completed
          ? "border-emerald-400/35 hover:border-emerald-300/50"
          : "border-border/70 hover:border-primary/35",
        className,
      )}
    >
      <div className="relative aspect-[3/4] overflow-hidden bg-muted">
        <GameCover
          name={name}
          steamAppId={steamAppId}
          coverUrl={coverUrl}
          quality="hero"
          className={cn(
            "absolute inset-0 size-full object-cover transition duration-500 group-hover:scale-[1.03]",
            completed && "saturate-[0.85]",
          )}
        />
        <div
          className={cn(
            "absolute inset-0 bg-gradient-to-t from-black/90 via-black/25 to-transparent",
            completed &&
              "from-black/92 via-emerald-950/35 to-emerald-900/20",
          )}
          aria-hidden
        />

        {completed && (
          <>
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top,rgba(52,211,153,0.28),transparent_70%)]"
              aria-hidden
            />
            <div className="absolute top-2 left-2 z-10">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300/40 bg-emerald-950/70 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-emerald-100 uppercase shadow-lg shadow-emerald-950/40 backdrop-blur-md">
                <span className="inline-flex size-4 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300">
                  <Trophy className="size-2.5" />
                </span>
                Cleared
              </div>
            </div>
            <div
              className="pointer-events-none absolute right-3 bottom-24 opacity-[0.14]"
              aria-hidden
            >
              <Trophy className="size-16 text-emerald-200" strokeWidth={1.25} />
            </div>
          </>
        )}

        {!completed && badge && (
          <div className="absolute top-2 left-2 z-10 max-w-[70%]">{badge}</div>
        )}

        {completed && badge && (
          <div className="absolute top-11 left-2 z-10 max-w-[70%]">{badge}</div>
        )}

        {showMenu && (
          <div className="absolute top-2 right-2 z-10">
            <button
              type="button"
              aria-label="More actions"
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              aria-controls={menuId}
              disabled={pending}
              onClick={() => setMenuOpen((value) => !value)}
              className={cn(
                "inline-flex size-8 items-center justify-center rounded-full border border-white/15 bg-black/55 text-white backdrop-blur-sm transition",
                "hover:bg-black/75",
                menuOpen && "bg-black/80",
              )}
            >
              <MoreHorizontal className="size-4" />
            </button>

            {menuOpen && (
              <div
                id={menuId}
                role="menu"
                className="absolute top-full right-0 z-20 mt-1.5 w-44 overflow-hidden rounded-lg border border-border bg-card py-1 shadow-xl shadow-black/40"
              >
                {menuItems.map((item) => {
                  const Icon = item.icon;
                  const itemClassName =
                    "flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-secondary/70 disabled:opacity-50";

                  if (item.href) {
                    return (
                      <a
                        key={item.id}
                        role="menuitem"
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        className={itemClassName}
                        onClick={() => setMenuOpen(false)}
                      >
                        {Icon ? (
                          <Icon className="size-3.5 text-muted-foreground" />
                        ) : null}
                        {item.label}
                      </a>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="menuitem"
                      disabled={pending || item.disabled}
                      className={itemClassName}
                      onClick={() => {
                        setMenuOpen(false);
                        item.onSelect?.();
                      }}
                    >
                      {Icon ? (
                        <Icon className="size-3.5 text-muted-foreground" />
                      ) : null}
                      {item.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        <div className="absolute inset-x-0 bottom-0 z-[1] space-y-2.5 p-3 pt-10">
          <div>
            <h3 className="line-clamp-2 font-display text-[0.95rem] leading-snug text-white drop-shadow">
              {name}
            </h3>
            {subtitle ? (
              <p className="mt-1 line-clamp-2 text-xs text-white/70">
                {subtitle}
              </p>
            ) : null}
            {completed && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-200/90">
                <Check className="size-3" />
                In the books
              </p>
            )}
          </div>

          {onPrimary && (
            <button
              type="button"
              disabled={pending}
              onClick={onPrimary}
              className={cn(
                "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-sm font-medium transition disabled:opacity-50",
                completed
                  ? "border border-emerald-300/30 bg-emerald-500/15 text-emerald-50 hover:bg-emerald-500/25"
                  : "bg-primary text-primary-foreground hover:bg-primary/85",
              )}
            >
              <Play className="size-3.5 fill-current" />
              {primaryLabel}
            </button>
          )}
          {footer}
        </div>
      </div>
    </article>
  );
}

/** Shared grid for cover cards across Library / Saved / Hidden / Backlog. */
export function CoverGameGrid({ children }: { children: ReactNode }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {children}
    </div>
  );
}
