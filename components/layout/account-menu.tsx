"use client";

import {
  Bookmark,
  ChevronDown,
  EyeOff,
  LayoutDashboard,
  LogOut,
  Settings,
  Layers,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { UserAvatar } from "@/components/user/user-avatar";
import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

type AccountMenuUser = {
  personaName: string | null;
  avatarUrl: string | null;
};

const MENU_LINKS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    description: "Overview and latest pick",
    icon: LayoutDashboard,
  },
  {
    href: "/saved",
    label: "Saved",
    description: "Games you bookmarked",
    icon: Bookmark,
  },
  {
    href: "/hidden",
    label: "Hidden",
    description: "Games you skipped",
    icon: EyeOff,
  },
  {
    href: "/personality",
    label: "Personality",
    description: "Your gaming archetype",
    icon: UserRound,
  },
  {
    href: "/backlog",
    label: "Backlog Health",
    description: "Score, stats, and forgotten gems",
    icon: Layers,
  },
  {
    href: "/settings",
    label: "Settings",
    description: "Learning and preferences",
    icon: Settings,
  },
] as const;

export function AccountMenu({ user }: { user: AccountMenuUser }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-2.5 text-sm transition",
          "hover:bg-muted hover:text-foreground",
          open && "bg-muted text-foreground",
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <UserAvatar
          name={user.personaName}
          avatarUrl={user.avatarUrl}
          className="size-6"
        />
        <span className="hidden max-w-28 truncate text-muted-foreground sm:inline">
          {user.personaName ?? "Account"}
        </span>
        <ChevronDown
          className={cn(
            "hidden size-3.5 text-muted-foreground transition sm:block",
            open && "rotate-180",
          )}
        />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          className="absolute top-full right-0 z-50 mt-2 w-64 overflow-hidden rounded-xl border border-border bg-card py-1 shadow-lg shadow-black/30"
        >
          <div className="border-b border-border/70 px-3 py-2.5">
            <p className="truncate text-sm font-medium">
              {user.personaName ?? "Steam user"}
            </p>
            <p className="text-xs text-muted-foreground">Your {APP_NAME} account</p>
          </div>

          <div className="py-1">
            {MENU_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  className="flex items-start gap-2.5 px-3 py-2 text-sm transition hover:bg-secondary/60"
                  onClick={() => setOpen(false)}
                >
                  <Icon className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <span className="min-w-0">
                    <span className="block font-medium">{item.label}</span>
                    <span className="block text-xs text-muted-foreground">
                      {item.description}
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="border-t border-border/70 py-1">
            <Link
              href="/api/auth/signout"
              role="menuitem"
              className="flex items-center gap-2.5 px-3 py-2 text-sm text-muted-foreground transition hover:bg-secondary/60 hover:text-foreground"
              onClick={() => setOpen(false)}
            >
              <LogOut className="size-3.5" />
              Sign out
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
