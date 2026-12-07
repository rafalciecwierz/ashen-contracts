import { z } from 'zod';
import {
  CHARACTER_NAME_MAX_LENGTH,
  CHARACTER_NAME_MIN_LENGTH,
  RACE_KEYS,
  STARTING_STAT_POINTS,
  StatKey,
} from '../game/character.js';

/**
 * Letters of any script, with a single space, apostrophe or hyphen allowed
 * only between them: "Ölrun", "Mal'ak", "Anne-Marie", not "R2D2" or "Bob--Bob".
 * The `u` flag is what makes `\p{L}` mean "a letter".
 */
const CHARACTER_NAME_PATTERN = /^\p{L}+(?:[ '-]\p{L}+)*$/u;

/**
 * Trimmed, then normalized to NFC, so a letter typed as a base letter plus a
 * combining mark ("O" + U+0308) becomes the single letter "Ö" that the pattern
 * and the database's case-insensitive unique index both see.
 */
export const characterNameSchema = z
  .string()
  .trim()
  .normalize('NFC')
  .min(CHARACTER_NAME_MIN_LENGTH)
  .max(CHARACTER_NAME_MAX_LENGTH)
  .regex(CHARACTER_NAME_PATTERN)
  .meta({ example: 'Ölrun' });

const statPointSchema = z.int().nonnegative();

/**
 * How the player distributes the starting points: the points only, never the
 * final stats, which the server computes by adding the base value. `satisfies`
 * keeps the keys in step with STAT_KEYS.
 */
export const statPointsSchema = z
  .strictObject({
    strength: statPointSchema,
    constitution: statPointSchema,
    dexterity: statPointSchema,
  } satisfies Record<StatKey, typeof statPointSchema>)
  .refine(
    (points) =>
      Object.values(points).reduce((sum, value) => sum + value, 0) ===
      STARTING_STAT_POINTS,
  )
  .meta({ example: { strength: 2, constitution: 0, dexterity: 1 } });

/** Body of `POST /characters`. */
export const createCharacterSchema = z.strictObject({
  name: characterNameSchema,
  race: z.enum(RACE_KEYS),
  statPoints: statPointsSchema,
});
export type CreateCharacterInput = z.infer<typeof createCharacterSchema>;
