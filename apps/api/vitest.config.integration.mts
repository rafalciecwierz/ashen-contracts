import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.integration-spec.ts'],
    // Applies the migrations to the test database before any file runs.
    globalSetup: ['test/globalSetup.ts'],
    // Files share one database and empty its tables between tests
    // (docs/DECISIONS.md #027), so two files must never run at once.
    fileParallelism: false,
    // AppModule validates the environment at startup (src/config/env.schema.ts).
    // Dummy values; they win over apps/api/.env, so tests never use real secrets.
    env: {
      NODE_ENV: 'test',
      // Its own database on the compose (or CI) Postgres, so tests never
      // touch development data. `migrate deploy` creates it when missing.
      DATABASE_URL:
        'postgresql://ashen:ashen@localhost:5432/ashen_contracts_test?schema=public',
      JWT_SECRET: 'integration-test-secret-not-used-anywhere-else',
      BFF_SECRET: 'integration-test-bff-secret-not-used-elsewhere',
    },
  },
});
