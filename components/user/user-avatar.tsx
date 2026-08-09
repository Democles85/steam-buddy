import { cn } from "@/lib/utils";

function initials(name: string | null | undefined): string {
  if (!name?.trim()) return "GP";
  const parts = name.trim().split(/\s+/).slice(0, 2);
  return parts.map((part) => part[0]?.toUpperCase() ?? "").join("") || "GP";
}

export function UserAvatar({
  name,
  avatarUrl,
  className,
}: {
  name?: string | null;
  avatarUrl?: string | null;
  className?: string;
}) {
  const label = name?.trim() || "Steam user";

  if (avatarUrl) {
    return (
      // Steam CDN avatars are fine as plain img tags.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={avatarUrl}
        alt={label}
        className={cn(
          "size-7 rounded-full border border-border object-cover",
          className,
        )}
        referrerPolicy="no-referrer"
      />
    );
  }

  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-full border border-border bg-secondary text-[10px] font-semibold text-secondary-foreground",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
