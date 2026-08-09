export { ARCHETYPES, getArchetypeById } from "./archetypes";
export {
  calculateConfidence,
  calculateGamingPersonality,
  calculateHabits,
  scoreArchetypes,
  selectPrimarySecondary,
  toPublicCard,
} from "./calculate";
export { personalityConfig, personalityWeights, TRAIT_LABELS } from "./config";
export {
  calculateTraitScores,
  traitMatchStrength,
  traitPrevalence,
} from "./traits";
export type {
  ArchetypeDefinition,
  ArchetypeScore,
  GamingArchetypeId,
  GamingPersonality,
  GamingTrait,
  PersonalityGameSignal,
  PersonalityInput,
  PersonalityHabits,
  PublicPersonalityCard,
  TraitScore,
} from "./types";
