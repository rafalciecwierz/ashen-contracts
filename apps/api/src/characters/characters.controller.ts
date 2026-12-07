import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import {
  createCharacterSchema,
  type CharacterResponse,
  type CreateCharacterInput,
  type JwtPayload,
} from '@ashen-contracts/shared';
import { CurrentUser } from '../auth/decorators';
import { CharactersService } from './characters.service';

@Controller('characters')
@ApiBearerAuth('Bearer')
export class CharactersController {
  constructor(private charactersService: CharactersService) {}

  @Get('me')
  findMine(@CurrentUser() user: JwtPayload): Promise<CharacterResponse> {
    return this.charactersService.findMine(user.sub);
  }

  @Post()
  create(
    @CurrentUser() user: JwtPayload,
    @Body({ schema: createCharacterSchema }) dto: CreateCharacterInput,
  ): Promise<CharacterResponse> {
    return this.charactersService.create(user.sub, dto);
  }
}
