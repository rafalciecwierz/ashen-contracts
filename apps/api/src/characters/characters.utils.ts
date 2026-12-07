import {
  BASE_STAT_VALUE,
  CharacterResponse,
  CreateCharacterInput,
} from '@ashen-contracts/shared';
import { Prisma } from '../generated/prisma/client';
import { CharacterStatValues, CharacterWithStats } from './characters.types';

const UNIQUE_CONSTRAINT_VIOLATION = 'P2002';
export const PLAYER_ID_INDEX = 'characters_playerId_key';
export const NAME_INDEX = 'characters_name_lower_key';

// No validation here: createCharacterSchema has already checked the points
// (whole, non-negative, adding up to STARTING_STAT_POINTS).
export function calculateStartingStats(
  points: CreateCharacterInput['statPoints'],
): CharacterStatValues {
  return {
    strength: BASE_STAT_VALUE + points.strength,
    constitution: BASE_STAT_VALUE + points.constitution,
    dexterity: BASE_STAT_VALUE + points.dexterity,
  };
}

// The relation is optional to Prisma because the stats row is a separate
// table, but every character is created together with it, so a missing row is
// broken data: a 500, not a character with zero stats.
export function toCharacterResponse(
  character: CharacterWithStats,
): CharacterResponse {
  const { stats } = character;
  if (!stats) {
    throw new Error(`Character ${character.id} has no stats row`);
  }
  return {
    id: character.id,
    name: character.name,
    race: character.race,
    stats: {
      strength: stats.strength,
      constitution: stats.constitution,
      dexterity: stats.dexterity,
    },
    createdAt: character.createdAt.toISOString(),
  };
}

// With the pg driver adapter, P2002 names the violated index under
// meta.driverAdapterError.cause.constraint (Prisma 7; checked against the test
// database), not in meta.target as without an adapter.
export function violatedUniqueIndex(error: unknown): string | undefined {
  if (
    !(error instanceof Prisma.PrismaClientKnownRequestError) ||
    error.code !== UNIQUE_CONSTRAINT_VIOLATION
  ) {
    return undefined;
  }
  const meta = error.meta as
    | { driverAdapterError?: { cause?: { constraint?: { index?: string } } } }
    | undefined;
  return meta?.driverAdapterError?.cause?.constraint?.index;
}
