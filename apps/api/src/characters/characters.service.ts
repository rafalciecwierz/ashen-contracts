import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ApiErrorCode,
  CharacterResponse,
  CreateCharacterInput,
} from '@ashen-contracts/shared';
import { PrismaService } from '../prisma/prisma.service';
import {
  calculateStartingStats,
  NAME_INDEX,
  PLAYER_ID_INDEX,
  toCharacterResponse,
  violatedUniqueIndex,
} from './characters.utils';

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

    return toCharacterResponse(character);
  }

  // The stats row is created in the same statement as the character (a nested
  // create runs in one transaction), so a character never exists without it.
  async create(
    playerId: string,
    input: CreateCharacterInput,
  ): Promise<CharacterResponse> {
    // No check before the insert: the unique indexes decide, so two concurrent
    // requests can't both create a character for one player or take one name.
    try {
      const character = await this.prisma.character.create({
        data: {
          playerId,
          name: input.name,
          race: input.race,
          stats: { create: calculateStartingStats(input.statPoints) },
        },
        include: { stats: true },
      });

      return toCharacterResponse(character);
    } catch (error) {
      const index = violatedUniqueIndex(error);
      // A repeated request breaks both indexes, and Postgres reports only one
      // of them, by the order the indexes were created. Checking for an
      // existing character makes "you already have one" win regardless.
      if (
        index === PLAYER_ID_INDEX ||
        (index === NAME_INDEX && (await this.hasCharacter(playerId)))
      ) {
        const code: ApiErrorCode = 'CHARACTER_ALREADY_EXISTS';
        throw new ConflictException({
          code,
          message: 'Player already has a character',
        });
      }
      if (index === NAME_INDEX) {
        const code: ApiErrorCode = 'CHARACTER_NAME_TAKEN';
        throw new ConflictException({ code, message: 'Name already taken' });
      }
      throw error;
    }
  }

  private async hasCharacter(playerId: string): Promise<boolean> {
    const character = await this.prisma.character.findUnique({
      where: { playerId },
      select: { id: true },
    });
    return character !== null;
  }
}
