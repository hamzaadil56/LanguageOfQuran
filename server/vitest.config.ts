import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.test.ts'],
    fileParallelism: false,
    pool: 'forks',
    env: {
      NODE_ENV: 'test',
      DATABASE_URL:
        process.env.TEST_DATABASE_URL ??
        'postgres://localhost:5432/language_of_quran_test',
      JWT_SECRET: 'test-secret-that-is-long-enough',
      UPLOADS_DIR: 'uploads-test',
    },
    testTimeout: 30000,
    hookTimeout: 60000,
  },
});
