import Link from "next/link";
import { notFound } from "next/navigation";

import { getPublicPersonalityAction } from "@/lib/actions/personality";
import { APP_NAME } from "@/lib/brand";
import { PersonalityShareCard } from "@/components/personality/personality-card";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export default async function PublicPersonalityPage({
  params,
}: {
  params: Promise<{ shareId: string }>;
}) {
  const { shareId } = await params;
  const card = await getPublicPersonalityAction(shareId);
  if (!card) notFound();

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 py-4">
      <div className="space-y-2 text-center">
        <p className="text-sm font-medium tracking-wide text-primary/90">
          Shared gaming personality
        </p>
        <h1 className="font-display text-2xl">A {APP_NAME} profile</h1>
      </div>

      <PersonalityShareCard card={card} />

      <div className="flex justify-center">
        <Button asChild>
          <Link href="/">Try {APP_NAME}</Link>
        </Button>
      </div>
    </div>
  );
}
