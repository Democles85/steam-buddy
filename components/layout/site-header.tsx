import { Gamepad2, Library, Sparkles } from "lucide-react";
import Link from "next/link";

import { getSessionUser } from "@/lib/auth";
import { APP_NAME } from "@/lib/brand";
import { BrandMark } from "@/components/brand/logo";
import { AccountMenu } from "@/components/layout/account-menu";
import { Button } from "@/components/ui/button";

export async function SiteHeader() {
  const user = await getSessionUser();

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center justify-between gap-3 px-4">
        <Link
          href={user ? "/dashboard" : "/"}
          className="font-display flex items-center gap-2.5 text-lg tracking-tight"
        >
          <BrandMark />
          <span>{APP_NAME}</span>
        </Link>

        <nav className="flex h-9 items-center gap-2">
          {user ? (
            <>
              <Button asChild size="lg" className="h-9 px-3">
                <Link href="/recommend">
                  <Sparkles />
                  <span className="hidden sm:inline">What should I play?</span>
                  <span className="sm:hidden">Play</span>
                </Link>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="h-9 px-3 text-muted-foreground"
              >
                <Link href="/library">
                  <Library />
                  <span className="hidden sm:inline">Library</span>
                </Link>
              </Button>
              <AccountMenu
                user={{
                  personaName: user.personaName,
                  avatarUrl: user.avatarUrl,
                }}
              />
            </>
          ) : (
            <Button asChild size="lg" className="h-9 px-3">
              {/* Plain <a>: Next.js Link would RSC-fetch the redirect and hit Steam CORS. */}
              <a href="/api/auth/steam">
                <Gamepad2 />
                Sign in with Steam
              </a>
            </Button>
          )}
        </nav>
      </div>
    </header>
  );
}
