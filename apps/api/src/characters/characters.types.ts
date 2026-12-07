import type { Prisma } from '../generated/prisma/client';

/** A character row loaded with its stats row (`include: { stats: true }`). */
export type CharacterWithStats = Prisma.CharacterGetPayload<{
  include: { stats: true };
}>;
