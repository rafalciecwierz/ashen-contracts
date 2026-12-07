import { Module, StandardSchemaValidationPipe } from '@nestjs/common';
import { APP_FILTER, APP_PIPE } from '@nestjs/core';
import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './config/env.schema';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { CharactersModule } from './characters/characters.module';
import { ApiExceptionFilter } from './common/errors/apiException.filter';
import { validationException } from './common/errors/validationException';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    PrismaModule,
    AuthModule,
    HealthModule,
    CharactersModule,
  ],
  providers: [
    // Registered here, not with app.useGlobalPipes()/useGlobalFilters() in
    // main.ts, so every app built from this module validates requests and
    // answers with the error contract, including integration tests.
    // The pipe validates each parameter against the schema attached to it,
    // e.g. @Body({ schema: registerSchema }), and passes the parsed value on.
    {
      provide: APP_PIPE,
      useValue: new StandardSchemaValidationPipe({
        exceptionFactory: validationException,
      }),
    },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
  ],
})
export class AppModule {}
