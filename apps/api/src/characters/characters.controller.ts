import { Controller, Get } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import type { CharacterResponse, JwtPayload } from '@ashen-contracts/shared';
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
}
