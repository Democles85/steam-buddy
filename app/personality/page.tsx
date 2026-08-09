import { redirect } from "next/navigation";

import { getGamingPersonalityAction } from "@/lib/actions/personality";
import { getSessionUser, getSteamLoginRedirectUrl } from "@/lib/auth";
import { PersonalityProfile } from "@/components/personality/personality-profile";

export const dynamic = "force-dynamic";

export default async function PersonalityPage() {
  const user = await getSessionUser();
  if (!user) redirect(getSteamLoginRedirectUrl());

  const data = await getGamingPersonalityAction();
  if (!data) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Could not load your gaming personality right now.
      </div>
    );
  }

  return (
    <PersonalityProfile
      personality={data.personality}
      previousName={data.previousName}
      sharingEnabled={data.sharingEnabled}
      shareUrl={data.shareUrl}
    />
  );
}
