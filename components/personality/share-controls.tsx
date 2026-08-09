"use client";

import { Check, Copy, Share2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, useTransition } from "react";

import { setPersonalitySharingAction } from "@/lib/actions/personality";
import { APP_NAME } from "@/lib/brand";
import { Button } from "@/components/ui/button";

function subscribeNoop() {
  return () => {};
}

export function PersonalityShareControls({
  sharingEnabled,
  shareUrl,
}: {
  sharingEnabled: boolean;
  shareUrl: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const origin = useSyncExternalStore(
    subscribeNoop,
    () => window.location.origin,
    () => "",
  );
  const canNativeShare = useSyncExternalStore(
    subscribeNoop,
    () => "share" in navigator,
    () => false,
  );
  const absoluteUrl = shareUrl && origin ? `${origin}${shareUrl}` : null;

  function toggleSharing(enabled: boolean) {
    startTransition(async () => {
      const result = await setPersonalitySharingAction(enabled);
      if (!result.ok) {
        setMessage(result.message ?? "Could not update sharing.");
        return;
      }
      setMessage(
        enabled
          ? "Sharing enabled — your public card is ready."
          : "Sharing disabled — old links no longer work.",
      );
      router.refresh();
    });
  }

  async function copyLink() {
    if (!absoluteUrl) return;
    try {
      await navigator.clipboard.writeText(absoluteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      setMessage("Could not copy link.");
    }
  }

  async function nativeShare() {
    if (!absoluteUrl || !navigator.share) return;
    try {
      await navigator.share({
        title: `My ${APP_NAME} personality`,
        text: `Check out my gaming personality on ${APP_NAME}.`,
        url: absoluteUrl,
      });
    } catch {
      // User cancelled — ignore.
    }
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border/80 bg-card/70 p-5">
      <div className="space-y-1">
        <h3 className="font-display text-lg">Share my personality</h3>
        <p className="text-sm text-muted-foreground">
          Public cards only include your archetype, top traits, and play totals —
          never your Steam ID or full library.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {sharingEnabled ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() => toggleSharing(false)}
            >
              Disable sharing
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={!absoluteUrl}
              onClick={() => void copyLink()}
            >
              {copied ? <Check /> : <Copy />}
              {copied ? "Copied" : "Copy link"}
            </Button>
            {canNativeShare && (
              <Button
                type="button"
                size="sm"
                disabled={!absoluteUrl}
                onClick={() => void nativeShare()}
              >
                <Share2 />
                Share
              </Button>
            )}
          </>
        ) : (
          <Button
            type="button"
            size="sm"
            disabled={pending}
            onClick={() => toggleSharing(true)}
          >
            Enable public sharing
          </Button>
        )}
      </div>

      {sharingEnabled && absoluteUrl && (
        <p className="truncate text-xs text-muted-foreground">{absoluteUrl}</p>
      )}
      {message && <p className="text-sm text-muted-foreground">{message}</p>}
    </div>
  );
}
