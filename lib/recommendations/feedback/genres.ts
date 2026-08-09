import { GENRE_ALIASES } from "../config";

/** Map raw game genre/tag slugs onto preference keys (rpg, horror, …). */
export function resolvePreferenceGenreKeys(slugs: string[]): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();

  for (const slug of slugs) {
    const lower = slug.toLowerCase();
    let matched: string | null = null;

    for (const [pref, aliases] of Object.entries(GENRE_ALIASES)) {
      if (pref === lower || aliases.includes(lower)) {
        matched = pref;
        break;
      }
    }

    const key = matched ?? lower;
    if (seen.has(key)) continue;
    seen.add(key);
    keys.push(key);
  }

  return keys;
}

export function humanizePreferenceKey(key: string): string {
  return key.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}
