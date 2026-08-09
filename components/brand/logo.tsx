import Image from "next/image";

import { cn } from "@/lib/utils";
import { APP_NAME } from "@/lib/brand";

/**
 * Exact Steam Buddy mascot cropped from the approved ChatGPT brand sheet.
 * Wordmark stays as normal UI text so it centers cleanly with the rest of the chrome.
 */
export function BrandMark({
  className,
  sparkles = false,
}: {
  className?: string;
  sparkles?: boolean;
}) {
  const src = sparkles ? "/brand/mascot.png" : "/brand/icon.png";
  return (
    <Image
      src={src}
      alt=""
      width={512}
      height={512}
      className={cn("size-9 shrink-0 object-contain", className)}
      aria-hidden
      unoptimized
    />
  );
}

export function BrandWordmark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "font-display text-lg font-semibold leading-none tracking-tight text-foreground",
        className,
      )}
    >
      {APP_NAME}
    </span>
  );
}

/** Mascot + normal text lockup (vertically centered). */
export function BrandLockup({
  className,
  markClassName,
  wordmarkClassName,
  sparkles = false,
}: {
  className?: string;
  markClassName?: string;
  wordmarkClassName?: string;
  sparkles?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark className={markClassName} sparkles={sparkles} />
      <BrandWordmark className={wordmarkClassName} />
    </span>
  );
}
