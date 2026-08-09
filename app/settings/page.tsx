import { redirect } from "next/navigation";

import { getLearnedPreferencesAction } from "@/lib/actions/feedback";
import { getSessionUser, getSteamLoginRedirectUrl } from "@/lib/auth";
import { LearnedPreferencesPanel } from "@/components/settings/learned-preferences";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getSessionUser();
  if (!user) redirect(getSteamLoginRedirectUrl());

  const learned = await getLearnedPreferencesAction();

  return (
    <LearnedPreferencesPanel
      preferences={learned.preferences}
      difficultyPercent={learned.difficultyPercent}
      sessionLengthPercent={learned.sessionLengthPercent}
      multiplayerPercent={learned.multiplayerPercent}
      insight={learned.insight}
      hasAnySignals={learned.hasAnySignals}
      hasResettableSignals={learned.hasResettableSignals}
    />
  );
}
