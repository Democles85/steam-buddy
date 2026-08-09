import { Library } from "lucide-react";

import { LibraryBrowser } from "@/components/library/library-browser";

export const dynamic = "force-dynamic";

export default function LibraryPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display flex items-center gap-2 text-3xl md:text-4xl">
          <Library className="size-7 text-primary" />
          Library
        </h1>
        <p className="text-muted-foreground">
          Search, sort, and filter the Steam games you already own.
        </p>
      </div>
      <LibraryBrowser />
    </div>
  );
}
