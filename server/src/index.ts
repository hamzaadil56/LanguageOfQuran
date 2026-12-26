import 'dotenv/config';
import { buildApp } from './app';
import { config } from './config';

async function main() {
  const app = await buildApp();
  try {
    await app.listen({ port: config.port, host: config.host });
    app.log.info(`OpenAPI docs: ${config.publicBaseUrl}/api/docs`);
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

void main();
