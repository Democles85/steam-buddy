import {
  BookOpen,
  Clock3,
  Flame,
  Library,
  RotateCcw,
  Trophy,
} from "lucide-react";

import type { BacklogHealthDto } from "@/lib/actions/backlog";
import type { RecommendationDto } from "@/lib/actions/recommendations";
import {
  formatHoursEstimate,
  healthToneEmoji,
} from "@/lib/backlog/format";
import { APP_NAME } from "@/lib/brand";
import { BacklogExplore } from "@/components/backlog/backlog-explore";
import { BacklogPicks } from "@/components/backlog/backlog-picks";
import { BreakdownBars } from "@/components/backlog/breakdown-bars";

function Metric({
  icon: Icon,
  label,
  value,
  hint,
}: {
  icon: typeof Library;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="min-w-0 rounded-xl bg-secondary/35 px-3.5 py-3">
      <div className="flex items-center gap-1.5 text-[11px] tracking-wide text-muted-foreground uppercase">
        <Icon className="size-3 text-primary" />
        {label}
      </div>
      <p className="mt-1 font-display text-2xl tabular-nums leading-none">
        {value}
      </p>
      {hint ? (
        <p className="mt-1.5 truncate text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function BacklogDashboard({
  data,
  recommendation,
}: {
  data: BacklogHealthDto;
  recommendation: RecommendationDto | null;
}) {
  const { stats, health, summary, breakdown, age, timeEstimate } = data;
  const empty = stats.totalLibrary === 0;

  return (
    <div className="animate-rise space-y-10">
      <header className="space-y-2">
        <p className="text-sm font-medium tracking-wide text-primary/90">
          Your backlog
        </p>
        <h1 className="font-display text-3xl md:text-4xl">Backlog Health</h1>
        <p className="max-w-2xl text-muted-foreground">
          See the state of your library, then dig into the games worth another
          shot.
        </p>
      </header>

      {empty ? (
        <section className="rounded-2xl border border-border/80 bg-card/80 px-6 py-10 text-center">
          <h2 className="font-display text-2xl">Your backlog is empty.</h2>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
            Either you&apos;re incredibly disciplined… or you haven&apos;t
            connected Steam yet.
          </p>
        </section>
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-border/80 bg-card/85">
            <div className="grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
              <div className="bg-[radial-gradient(ellipse_at_top_left,rgba(111,157,181,0.18),transparent_55%)] px-6 py-7 md:px-8 md:py-8">
                <p className="text-xs font-medium tracking-[0.16em] text-muted-foreground uppercase">
                  Health score
                </p>
                {health.insufficientData || health.score == null ? (
                  <>
                    <p className="font-display mt-3 text-5xl">—</p>
                    <p className="mt-2 text-muted-foreground">
                      Not enough data yet
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-display mt-3 text-6xl tabular-nums tracking-tight">
                      {health.score}
                      <span className="ml-2 text-2xl text-muted-foreground">
                        / 100
                      </span>
                    </p>
                    <p className="mt-3 text-base">
                      {healthToneEmoji(health.category?.tone)}{" "}
                      {health.category?.label}
                    </p>
                  </>
                )}
                <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {summary}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 border-t border-border/60 p-4 sm:grid-cols-3 lg:border-t-0 lg:border-l lg:p-5">
                <Metric
                  icon={Library}
                  label="Owned"
                  value={stats.totalLibrary.toLocaleString()}
                />
                <Metric
                  icon={BookOpen}
                  label="Unplayed"
                  value={stats.unplayed.toLocaleString()}
                  hint={`${stats.unplayedPercentage}% of library`}
                />
                <Metric
                  icon={RotateCcw}
                  label="Started"
                  value={(stats.started + stats.playing).toLocaleString()}
                />
                <Metric
                  icon={Trophy}
                  label="Completed"
                  value={stats.completed.toLocaleString()}
                  hint={`${stats.completedPercentage}%`}
                />
                <Metric
                  icon={Flame}
                  label="Active"
                  value={stats.activeCount.toLocaleString()}
                />
                <Metric
                  icon={Clock3}
                  label="Session est."
                  value={
                    timeEstimate.sessionHoursKnown != null
                      ? formatHoursEstimate(timeEstimate.sessionHoursKnown)
                      : "—"
                  }
                />
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-border/80 bg-card/80 p-5 md:p-6">
            <div className="mb-4">
              <h2 className="font-display text-2xl">Play something</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                A sticky backlog challenge — separate from What should I play?
                on your dashboard.
              </p>
            </div>
            <BacklogPicks initialRecommendation={recommendation} />
          </section>

          <BacklogExplore games={data.games} config={data.config} />

          <section className="space-y-4">
            <div>
              <h2 className="font-display text-2xl">Library breakdown</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                How your collection is split — and how long it might take to
                give the backlog a real session.
              </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-border/80 bg-card/70 p-5">
                <h3 className="text-sm font-medium text-foreground/90">
                  Composition
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  You own {stats.totalLibrary} games; {stats.unplayed} are still
                  untouched.
                </p>
                <div className="mt-5">
                  <BreakdownBars slices={breakdown} />
                </div>
              </div>

              <div className="rounded-2xl border border-border/80 bg-card/70 p-5">
                <h3 className="text-sm font-medium text-foreground/90">
                  Time to taste-test
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {timeEstimate.note}
                </p>
                {timeEstimate.sessionHoursKnown != null ? (
                  <>
                    <p className="font-display mt-4 text-3xl tabular-nums">
                      {formatHoursEstimate(timeEstimate.sessionHoursKnown)}
                    </p>
                    <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                      {timeEstimate.dailyEquivalents.map((row) => (
                        <li
                          key={row.hoursPerDay}
                          className="flex justify-between gap-3 border-b border-border/50 py-1.5 last:border-0"
                        >
                          <span>{row.hoursPerDay}h / day</span>
                          <span className="tabular-nums text-foreground/90">
                            {row.years != null && row.years >= 0.1
                              ? `~${row.years} years`
                              : row.days != null
                                ? `~${row.days} days`
                                : "—"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : (
                  <p className="mt-4 text-sm text-muted-foreground">
                    No reliable time estimate yet.
                  </p>
                )}
              </div>
            </div>

            {age.source !== "unavailable" && age.buckets.length > 0 && (
              <div className="rounded-2xl border border-border/80 bg-card/70 p-5">
                <h3 className="text-sm font-medium text-foreground/90">
                  How long have they been waiting?
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Based on when each game was first tracked in {APP_NAME}.
                </p>
                <ul className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {age.buckets.map((bucket) => (
                    <li
                      key={bucket.id}
                      className="rounded-xl bg-secondary/40 px-3 py-3"
                    >
                      <p className="text-xs text-muted-foreground">
                        {bucket.label}
                      </p>
                      <p className="mt-1 font-display text-xl tabular-nums">
                        {bucket.count}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <p className="text-xs text-muted-foreground">
            Abandoned means last played more than{" "}
            {data.config.abandonedAfterDays} days ago (unless marked Playing).
            Unplayed uses a {data.config.unplayedThresholdMinutes}-minute
            threshold. Estimates use session-length metadata, not invented
            completion times.
          </p>
        </>
      )}
    </div>
  );
}
