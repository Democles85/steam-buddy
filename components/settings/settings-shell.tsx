import { APP_NAME } from "@/lib/brand";
import { SettingsNav } from "@/components/settings/settings-nav";

export function SettingsShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="animate-rise space-y-8">
      <header className="space-y-2">
        <p className="text-sm font-medium tracking-wide text-primary/90">
          {APP_NAME}
        </p>
        <h1 className="font-display text-3xl md:text-4xl">Settings</h1>
        <p className="max-w-2xl text-muted-foreground">
          Tune {APP_NAME} without digging through menus.
        </p>
      </header>

      <div className="grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-8">
        <SettingsNav />
        <div className="min-w-0 space-y-6">{children}</div>
      </div>
    </div>
  );
}
