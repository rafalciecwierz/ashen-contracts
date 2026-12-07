/**
 * Game rules for characters, shared by the API (validation) and the web app
 * (translations keyed by these strings). Rules live in code, content in the
 * database: docs/DECISIONS.md #026.
 * @see docs/features/02-character-creation.md
 */

/** Playable races. In v0.1 a race is flavor only. */
export const RACE_KEYS = ['human', 'elf', 'dwarf'] as const;
export type RaceKey = (typeof RACE_KEYS)[number];

/** The character's stats; each is a column of the `characters` table. */
export const STAT_KEYS = ['strength', 'constitution', 'dexterity'] as const;
export type StatKey = (typeof STAT_KEYS)[number];
