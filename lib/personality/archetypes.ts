import type { ArchetypeDefinition } from "./types";

export const ARCHETYPES: ArchetypeDefinition[] = [
  {
    id: "STORY_SEEKER",
    name: "The Story Seeker",
    emoji: "📖",
    tagline: "You don't just play games. You get attached to them.",
    description:
      "You play games for the worlds, characters, and stories. Once a game pulls you in, you're willing to spend serious time getting lost in it.",
    defining:
      "You tend to gravitate toward memorable characters, narrative momentum, and games that give you a reason to keep going.",
    traits: {
      STORY: 1.0,
      EXPLORATION: 0.7,
      RPG: 0.65,
      LONG_SESSIONS: 0.4,
    },
  },
  {
    id: "COMPLETIONIST",
    name: "The Completionist",
    emoji: "🏆",
    tagline: "You don't just finish games. You finish everything.",
    description:
      "Empty objectives and unfinished arcs bother you. When you commit, you like to see things through.",
    defining:
      "Completed titles and deep playtime show up often in your history — finishing feels like part of the fun.",
    traits: {
      COMPLETIONIST: 1.0,
      CHALLENGE: 0.45,
      EXPLORATION: 0.4,
      LONG_SESSIONS: 0.35,
    },
  },
  {
    id: "EXPLORER",
    name: "The Explorer",
    emoji: "🗺️",
    tagline: "Point the way vaguely. You'll find the rest.",
    description:
      "Give you a huge world and a vague direction and you'll happily disappear for hours.",
    defining:
      "Open spaces, adventure, and discovery pull harder than short checklist sessions.",
    traits: {
      EXPLORATION: 1.0,
      DISCOVERY: 0.55,
      STORY: 0.35,
      LONG_SESSIONS: 0.4,
    },
  },
  {
    id: "COMPETITOR",
    name: "The Competitor",
    emoji: "🎯",
    tagline: "You're not only playing to pass time. You're playing to win.",
    description:
      "Competition, skill checks, and multiplayer pressure energize you more than cozy downtime.",
    defining:
      "Your library and prefs lean toward contested play — ranking up beats winding down.",
    traits: {
      COMPETITION: 1.0,
      SOCIAL: 0.7,
      ACTION: 0.45,
      CHALLENGE: 0.4,
    },
  },
  {
    id: "STRATEGIST",
    name: "The Strategist",
    emoji: "♟️",
    tagline: "Think first. Regret less.",
    description:
      "You'd rather plan for five minutes and win than rush in and undo it all.",
    defining:
      "Strategy, tactics, and systems-heavy games show up where your attention actually goes.",
    traits: {
      STRATEGY: 1.0,
      CHALLENGE: 0.45,
      CREATIVITY: 0.3,
    },
  },
  {
    id: "CHAOS_GAMER",
    name: "The Chaos Gamer",
    emoji: "🎲",
    tagline: "Your library makes no sense. That's the point.",
    description:
      "Variety wins. Action, indie surprises, and sudden mood swings all belong on the same shelf.",
    defining:
      "No single lane dominates — you bounce between styles and somehow it still fits.",
    traits: {
      ACTION: 0.7,
      DISCOVERY: 0.7,
      INDIE: 0.55,
      SOCIAL: 0.35,
      COMPETITION: 0.3,
    },
  },
  {
    id: "COZY_GAMER",
    name: "The Cozy Gamer",
    emoji: "☕",
    tagline: "Build something nice. Forget the outside world.",
    description:
      "Sometimes you just want low intensity, creative space, and a place that feels safe to linger.",
    defining:
      "Relaxing vibes, simulation, and creative sandboxes keep calling you back.",
    traits: {
      CHILL: 1.0,
      CREATIVITY: 0.7,
      SHORT_SESSIONS: 0.35,
      INDIE: 0.25,
    },
  },
  {
    id: "CHALLENGE_SEEKER",
    name: "The Challenge Seeker",
    emoji: "⚔️",
    tagline: "If it isn't hard, is it even a game?",
    description:
      "Difficulty is part of the appeal. You want systems that push back.",
    defining:
      "Hardcore tags, challenging moods, and tough clears show up in what you stick with.",
    traits: {
      CHALLENGE: 1.0,
      ACTION: 0.45,
      COMPLETIONIST: 0.35,
      COMPETITION: 0.3,
    },
  },
  {
    id: "COLLECTOR",
    name: "The Collector",
    emoji: "📚",
    tagline: "You don't have a backlog. You have a second career.",
    description:
      "Owning possibilities matters. Your shelf is a museum of games you might play someday.",
    defining:
      "A wide library and a healthy backlog say as much about you as any single genre.",
    traits: {
      COLLECTOR: 1.0,
      DISCOVERY: 0.45,
      INDIE: 0.35,
    },
  },
  {
    id: "INDIE_DISCOVERER",
    name: "The Indie Discoverer",
    emoji: "✨",
    tagline: "Blockbusters can wait. Hidden gems first.",
    description:
      "While others chase the latest megahit, you're digging through Steam's weird corners.",
    defining:
      "Indie and discovery signals outweigh mainstream action in your mix.",
    traits: {
      INDIE: 1.0,
      DISCOVERY: 0.85,
      CREATIVITY: 0.35,
      CHILL: 0.25,
    },
  },
];

export function getArchetypeById(id: string) {
  return ARCHETYPES.find((item) => item.id === id) ?? null;
}
