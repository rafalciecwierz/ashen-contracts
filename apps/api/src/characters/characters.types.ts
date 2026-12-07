import type { StatKey } from '@ashen-contracts/shared';
import type { Prisma } from '../generated/prisma/client';

export type CharacterWithStats = Prisma.CharacterGetPayload<{
  include: { stats: true };
}>;

export type CharacterStatValues = Record<StatKey, number>;
