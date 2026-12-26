import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT ?? 4000),
  host: process.env.HOST ?? '0.0.0.0',
  databaseUrl:
    process.env.DATABASE_URL ??
    'postgres://localhost:5432/language_of_quran',
  jwtSecret: process.env.JWT_SECRET ?? 'dev-change-me-secret',
  uploadsDir: process.env.UPLOADS_DIR ?? 'uploads',
  publicBaseUrl: process.env.PUBLIC_BASE_URL ?? 'http://localhost:4000',
  seedAdminEmail: process.env.SEED_ADMIN_EMAIL ?? 'admin@loq.local',
  seedAdminPassword: process.env.SEED_ADMIN_PASSWORD ?? 'admin123',
  nodeEnv: process.env.NODE_ENV ?? 'development',
};
