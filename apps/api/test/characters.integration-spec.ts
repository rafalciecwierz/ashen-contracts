import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Server } from 'node:http';
import request from 'supertest';
import type {
  ApiErrorResponse,
  CharacterResponse,
  CreateCharacterInput,
} from '@ashen-contracts/shared';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';
import { resetDatabase } from './database';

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

  async function playerToken(email = 'player@example.com'): Promise<string> {
    const player = await prisma.player.create({
      data: { email, passwordHash: 'not-a-real-hash' },
    });
    return jwt.signAsync({ sub: player.id, email: player.email });
  }

  const newCharacter: CreateCharacterInput = {
    name: 'Ölrun',
    race: 'dwarf',
    statPoints: { strength: 2, constitution: 0, dexterity: 1 },
  };

  function createCharacter(token: string, body: object = newCharacter) {
    return request(app.getHttpServer())
      .post('/characters')
      .auth(token, { type: 'bearer' })
      .send(body);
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

  describe('POST /characters', () => {
    it('creates the character with the base value added to each stat', async () => {
      const token = await playerToken();

      const res = await createCharacter(token).expect(201);

      expect(res.body).toEqual({
        id: expect.any(String) as unknown,
        name: 'Ölrun',
        race: 'dwarf',
        stats: { strength: 3, constitution: 1, dexterity: 2 },
        createdAt: expect.any(String) as unknown,
      });
    });

    it('makes the new character the one GET /characters/me returns', async () => {
      const token = await playerToken();
      const created = (await createCharacter(token).expect(201))
        .body as CharacterResponse;

      const res = await request(app.getHttpServer())
        .get('/characters/me')
        .auth(token, { type: 'bearer' })
        .expect(200);

      expect(res.body).toEqual(created);
    });

    it('rejects a second character for the same player with 409 CHARACTER_ALREADY_EXISTS', async () => {
      const token = await playerToken();
      await createCharacter(token).expect(201);

      const res = await createCharacter(token, {
        ...newCharacter,
        name: 'Zbyszko',
      }).expect(409);

      expect((res.body as ApiErrorResponse).code).toBe(
        'CHARACTER_ALREADY_EXISTS',
      );
    });

    it('rejects a name another player took, in any case, with 409 CHARACTER_NAME_TAKEN', async () => {
      await createCharacter(await playerToken('first@example.com')).expect(201);
      const token = await playerToken('second@example.com');

      const res = await createCharacter(token, {
        ...newCharacter,
        name: 'ÖLRUN',
      }).expect(409);

      expect((res.body as ApiErrorResponse).code).toBe('CHARACTER_NAME_TAKEN');
    });

    it('answers a repeated identical request with CHARACTER_ALREADY_EXISTS', async () => {
      const token = await playerToken();
      await createCharacter(token).expect(201);

      const res = await createCharacter(token).expect(409);

      expect((res.body as ApiErrorResponse).code).toBe(
        'CHARACTER_ALREADY_EXISTS',
      );
    });

    it('creates one character when the same player sends two requests at once', async () => {
      const token = await playerToken();

      const responses = await Promise.all([
        createCharacter(token),
        createCharacter(token, { ...newCharacter, name: 'Zbyszko' }),
      ]);

      expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
      const conflict = responses.find((res) => res.status === 409);
      expect((conflict?.body as ApiErrorResponse).code).toBe(
        'CHARACTER_ALREADY_EXISTS',
      );
    });

    it('gives a name to only one of two players who take it at once', async () => {
      const [first, second] = await Promise.all([
        playerToken('first@example.com'),
        playerToken('second@example.com'),
      ]);

      const responses = await Promise.all([
        createCharacter(first),
        createCharacter(second, { ...newCharacter, name: 'ölrun' }),
      ]);

      expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
      const conflict = responses.find((res) => res.status === 409);
      expect((conflict?.body as ApiErrorResponse).code).toBe(
        'CHARACTER_NAME_TAKEN',
      );
    });

    it.each([
      ['an unknown race', { ...newCharacter, race: 'troll' }, 'race'],
      [
        'points that add up to more than 3',
        {
          ...newCharacter,
          statPoints: { strength: 3, constitution: 3, dexterity: 3 },
        },
        'statPoints',
      ],
      [
        'final stats sent along',
        { ...newCharacter, stats: { strength: 9 } },
        'stats',
      ],
    ])(
      'rejects %s with 400 VALIDATION_FAILED and creates nothing',
      async (_case, body, field) => {
        const token = await playerToken();

        const res = await createCharacter(token, body).expect(400);

        const error = res.body as ApiErrorResponse;
        expect(error.code).toBe('VALIDATION_FAILED');
        expect(error.details?.map((detail) => detail.field)).toEqual([field]);
        await request(app.getHttpServer())
          .get('/characters/me')
          .auth(token, { type: 'bearer' })
          .expect(404);
      },
    );
  });

  it.each([
    ['GET', '/characters/me'],
    ['POST', '/characters'],
  ])('answers %s %s without a token with 401', async (method, path) => {
    const server = request(app.getHttpServer());
    const req = method === 'GET' ? server.get(path) : server.post(path);

    await req.send(newCharacter).expect(401);
  });
});
