import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server } from 'node:http';
import request from 'supertest';
import type { ApiErrorResponse } from '@ashen-contracts/shared';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';
import { resetDatabase } from './database';

// Runs against the real test database (docs/DECISIONS.md #027): the unique
// indexes that decide one character per player and unique names are part of
// what is tested.
describe('Characters (integration)', () => {
  let app: INestApplication<Server>;
  let prisma: PrismaService;
  let jwt: JwtService;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
    jwt = app.get(JwtService);
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  // A player straight in the database and a token for them, instead of
  // register and login over HTTP, which have their own tests and rate limits.
  async function playerToken(email = 'player@example.com'): Promise<string> {
    const player = await prisma.player.create({
      data: { email, passwordHash: 'not-a-real-hash' },
    });
    return jwt.signAsync({ sub: player.id, email: player.email });
  }

  describe('GET /characters/me', () => {
    it('returns 404 CHARACTER_NOT_FOUND before the player creates a character', async () => {
      const token = await playerToken();

      const res = await request(app.getHttpServer())
        .get('/characters/me')
        .auth(token, { type: 'bearer' })
        .expect(404);

      expect((res.body as ApiErrorResponse).code).toBe('CHARACTER_NOT_FOUND');
    });
  });
});
