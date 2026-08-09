"use client";

import { Download, LoaderCircle, RefreshCw } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { importLibraryAction } from "@/lib/actions/library";
import { Button } from "@/components/ui/button";

export function LibrarySyncControls() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [active, setActive] = useState<"import" | "force" | null>(null);

  function run(force: boolean) {
    setMessage(null);
    setActive(force ? "force" : "import");
    startTransition(async () => {
      const result = await importLibraryAction(force);
      setMessage(result.message);
      setActive(null);
      if (result.ok) router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        <Button disabled={pending} onClick={() => run(false)}>
          {pending && active === "import" ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <Download />
          )}
          {pending && active === "import" ? "Importing…" : "Import Steam library"}
        </Button>
        <Button
          disabled={pending}
          variant="outline"
          onClick={() => run(true)}
        >
          {pending && active === "force" ? (
            <LoaderCircle className="animate-spin" />
          ) : (
            <RefreshCw />
          )}
          {pending && active === "force" ? "Refreshing…" : "Force refresh"}
        </Button>
      </div>
      {/* Reserved line so the card/buttons don't jump when status appears. */}
      <p className="min-h-5 text-sm text-muted-foreground" aria-live="polite">
        {message ?? "\u00a0"}
      </p>
    </div>
  );
}
