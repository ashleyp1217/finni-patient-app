import { defineConfig } from 'vitest/config';

process.loadEnvFile('../.env');

// Tests wipe data, so they always use a separate "<name>_test" database.
const url = new URL(process.env.DATABASE_URL!);
const devUrl = url.toString();
url.pathname = `${url.pathname}_test`;

const env = {
  DEV_DATABASE_URL: devUrl,
  DATABASE_URL: url.toString(),
  SESSION_SECRET: 'test-only-secret-that-is-at-least-32-chars',
  NODE_ENV: 'test',
};
Object.assign(process.env, env);

export default defineConfig({
  test: { env, globalSetup: './tests/globalSetup.ts', fileParallelism: false },
});
