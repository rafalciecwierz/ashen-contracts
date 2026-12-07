import { z } from 'zod';
import { RACE_KEYS } from '../game/character.js';

/** Body of `POST /characters`. */
export const createCharacterSchema = z.strictObject({
  name: z.string().trim(),
  race: z.enum(RACE_KEYS),
  statPoints: z.strictObject({
    strength: z.number(),
    constitution: z.number(),
    dexterity: z.number(),
  }),
});
export type CreateCharacterInput = z.infer<typeof createCharacterSchema>;
