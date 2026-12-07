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

/** Value of every stat before any points are added. */
export const BASE_STAT_VALUE = 1;

/** Points the player distributes among the stats at creation (the awakening). */
export const STARTING_STAT_POINTS = 3;

/** Bounds of a character's name, counted after trimming. */
export const CHARACTER_NAME_MIN_LENGTH = 3;
export const CHARACTER_NAME_MAX_LENGTH = 20;
