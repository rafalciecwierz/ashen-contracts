import { Injectable, NotFoundException } from '@nestjs/common';
import { ApiErrorCode, CharacterResponse } from '@ashen-contracts/shared';
import { PrismaService } from '../prisma/prisma.service';
import { CharacterWithStats } from './characters.types';

// The relation is optional to Prisma because the stats row is a separate
// table, but every character is created together with it, so a missing row is
// broken data: a 500, not a character with zero stats.
function toResponse(character: CharacterWithStats): CharacterResponse {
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

@Injectable()
export class CharactersService {
  constructor(private prisma: PrismaService) {}

  async findMine(playerId: string): Promise<CharacterResponse> {
    const character = await this.prisma.character.findUnique({
      where: { playerId },
      include: { stats: true },
    });

    if (!character) {
      const code: ApiErrorCode = 'CHARACTER_NOT_FOUND';
      throw new NotFoundException({ code, message: 'Character not found' });
    }

    return toResponse(character);
  }
}
