import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

export function SettingsSection({
  title,
  description,
  icon: Icon,
  children,
  footer,
  className,
}: {
  title: string;
  description?: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  footer?: React.ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-2xl border border-border/80 bg-card/80",
        className,
      )}
    >
      <div className="border-b border-border/60 px-5 py-5 md:px-6">
        <div className="flex items-start gap-3">
          {Icon && (
            <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl border border-border bg-secondary/50 text-primary">
              <Icon className="size-4" />
            </span>
          )}
          <div className="min-w-0 space-y-1">
            <h2 className="font-display text-xl md:text-2xl">{title}</h2>
            {description && (
              <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                {description}
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-6 px-5 py-5 md:px-6 md:py-6">{children}</div>

      {footer && (
        <div className="border-t border-border/60 bg-muted/20 px-5 py-4 md:px-6">
          {footer}
        </div>
      )}
    </section>
  );
}
