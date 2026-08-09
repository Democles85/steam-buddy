import {
  ClipboardList,
  Gamepad2,
  Library,
  Link2,
  Sparkles,
  Trophy,
} from "lucide-react";
import Link from "next/link";

import { getSessionUser } from "@/lib/auth";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { BrandMark } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ authError?: string; authRequired?: string }>;
}) {
  const params = await searchParams;
  const user = await getSessionUser();

  return (
    <div className="space-y-16">
      <section className="animate-rise grid gap-10 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <BrandMark className="size-10" />
            <p className="font-display text-sm uppercase tracking-[0.2em] text-primary">
              {APP_NAME}
            </p>
          </div>
          <h1 className="max-w-xl font-display text-4xl leading-tight md:text-5xl">
            {APP_TAGLINE}
          </h1>
          <p className="max-w-lg text-base text-muted-foreground md:text-lg">
            Sign in with Steam, import your library, answer a few quick questions,
            and get ranked recommendations with clear reasons.
          </p>
          <div className="flex flex-wrap gap-3">
            {user ? (
              <Button asChild size="lg">
                <Link href="/recommend">
                  <Sparkles />
                  What should I play?
                </Link>
              </Button>
            ) : (
              <Button asChild size="lg">
                {/* Plain <a>: Next.js Link would RSC-fetch the redirect and hit Steam CORS. */}
                <a href="/api/auth/steam">
                  <Gamepad2 />
                  Sign in with Steam
                </a>
              </Button>
            )}
            <Button asChild variant="outline" size="lg">
              <Link href={user ? "/library" : "#how-it-works"}>
                {user ? <Library /> : <ClipboardList />}
                {user ? "View library" : "How it works"}
              </Link>
            </Button>
          </div>
          {(params.authError || params.authRequired) && (
            <p className="text-sm text-destructive">
              {params.authError
                ? "Steam sign-in failed. Please try again."
                : "Sign in with Steam to continue."}
            </p>
          )}
        </div>

        <aside className="animate-cover overflow-hidden rounded-2xl border border-border bg-card">
          <div className="relative min-h-[280px] bg-[linear-gradient(145deg,#1a2430,#0d1218_55%,#18222c)] p-6">
            <Badge className="mb-4">
              <Trophy className="size-3" />
              Example pick
            </Badge>
            <h2 className="font-display text-3xl">Hades</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Action · Roguelike · 42h played
            </p>
            <p className="mt-6 max-w-sm text-sm leading-relaxed text-foreground/90">
              Recommended because you enjoy action games, it fits a short
              session, and you haven&apos;t launched it recently.
            </p>
          </div>
        </aside>
      </section>

      <section id="how-it-works" className="grid gap-6 md:grid-cols-3">
        {[
          {
            title: "Connect Steam",
            body: `Sign in once. ${APP_NAME} stores your Steam ID and imports ownership data.`,
            icon: Link2,
          },
          {
            title: "Answer a few questions",
            body: "Mood, time available, multiplayer preference, and genres — or surprise me.",
            icon: ClipboardList,
          },
          {
            title: "Get a ranked shortlist",
            body: "Deterministic scoring with human-readable explanations for every pick.",
            icon: Sparkles,
          },
        ].map((step) => (
          <article
            key={step.title}
            className="rounded-xl border border-border bg-card/70 p-5"
          >
            <div className="mb-3 inline-flex size-9 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
              <step.icon className="size-4" />
            </div>
            <h3 className="font-display text-xl">{step.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{step.body}</p>
          </article>
        ))}
      </section>
    </div>
  );
}
