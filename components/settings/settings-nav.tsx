"use client";

import { Brain, CircleUserRound, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { APP_NAME } from "@/lib/brand";
import { cn } from "@/lib/utils";

type SettingsNavItem = {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
  soon?: boolean;
};

const NAV: SettingsNavItem[] = [
  {
    href: "/settings",
    label: "Learning",
    description: `What ${APP_NAME} picks up from your feedback`,
    icon: Brain,
  },
  {
    href: "/settings/account",
    label: "Account",
    description: "Profile and Steam connection",
    icon: CircleUserRound,
    soon: true,
  },
];

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Settings sections"
      className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0"
    >
      {NAV.map((item) => {
        const Icon = item.icon;
        const active =
          item.href === "/settings"
            ? pathname === "/settings"
            : pathname.startsWith(item.href);

        const content = (
          <>
            <span
              className={cn(
                "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg border",
                active
                  ? "border-primary/40 bg-primary/15 text-primary"
                  : "border-border/80 bg-secondary/40 text-muted-foreground",
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="text-sm font-medium">{item.label}</span>
                {item.soon && (
                  <span className="rounded-md bg-secondary px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                    Soon
                  </span>
                )}
              </span>
              <span className="mt-0.5 hidden text-xs leading-relaxed text-muted-foreground lg:block">
                {item.description}
              </span>
            </span>
          </>
        );

        if (item.soon) {
          return (
            <div
              key={item.href}
              className="flex min-w-[180px] items-start gap-3 rounded-xl border border-transparent px-3 py-2.5 opacity-60 lg:min-w-0"
            >
              {content}
            </div>
          );
        }

        return (
          <Link
            key={item.href}
            href={item.href}
            className={cn(
              "flex min-w-[180px] items-start gap-3 rounded-xl border px-3 py-2.5 transition lg:min-w-0",
              active
                ? "border-border bg-card text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.03)]"
                : "border-transparent text-muted-foreground hover:border-border/70 hover:bg-card/50 hover:text-foreground",
            )}
          >
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
