import { Sparkles } from "lucide-react";

import { Questionnaire } from "@/components/recommend/questionnaire";
import { APP_NAME } from "@/lib/brand";

export const dynamic = "force-dynamic";

export default function RecommendPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h1 className="font-display flex items-center gap-2 text-3xl md:text-4xl">
          <Sparkles className="size-7 text-primary" />
          What should I play?
        </h1>
        <p className="max-w-2xl text-muted-foreground">
          Answer a few quick questions. {APP_NAME} will score your Steam library
          and explain each pick.
        </p>
      </div>
      <Questionnaire />
    </div>
  );
}
