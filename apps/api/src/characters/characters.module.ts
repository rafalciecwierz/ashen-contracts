import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { CharactersController } from './characters.controller';
import { CharactersService } from './characters.service';

@Module({
  imports: [PrismaModule],
  providers: [CharactersService],
  controllers: [CharactersController],
})
export class CharactersModule {}
