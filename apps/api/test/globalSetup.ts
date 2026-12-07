import { execFileSync } from 'node:child_process';
import type { TestProject } from 'vitest/node';

// `test.env` reaches the test workers, not this setup, so the URL is read from
// the resolved config and handed to the Prisma CLI explicitly.
export default function setup(project: TestProject) {
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: project.config.env.DATABASE_URL },
    stdio: 'inherit',
  });
}
