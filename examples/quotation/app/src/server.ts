/**
 * Quotation app server: Fastify + the OpenSilk core plugins (request context with tenant RLS, authentication,
 * standard errors) + the quotation actions mounted as REST. Migrations: core first, then this app.
 *
 *   DATABASE_URL=postgres://… JWT_SECRET=… node src/server.ts        (listens on PORT, default 4100)
 */
import Fastify from 'fastify';
import { fileURLToPath } from 'node:url';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';
import { registerRequestContext } from '@bizcity/platform/core/request-context';
import { authPlugin } from '@bizcity/platform/core/auth';
import { registerErrorHandler } from '@bizcity/platform/core/http';
import { mountActions } from '@bizcity/platform/core/actions';
import { runMigrations } from '@bizcity/platform/db/migrate';
import { PLATFORM_MIGRATIONS_DIR } from '@bizcity/platform/db/paths';
import { ACTIONS } from './actions.ts';

export const MIGRATIONS = [
  { name: 'platform', dir: PLATFORM_MIGRATIONS_DIR },
  { name: 'quotation', dir: fileURLToPath(new URL('../migrations/', import.meta.url)) },
];

export async function migrate(connectionString = process.env.DATABASE_URL, log: (m: string) => void = () => {}): Promise<string[]> {
  return runMigrations(log, { connectionString, sources: MIGRATIONS });
}

export async function buildApp() {
  const app = Fastify({ logger: process.env.LOG_LEVEL === 'debug' });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);
  registerRequestContext(app);
  await app.register(authPlugin);
  registerErrorHandler(app);
  app.get('/health', { config: { public: true } }, async () => ({ ok: true }));
  mountActions(app, ACTIONS);
  await app.ready();
  return app;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === (await import('node:fs')).realpathSync(process.argv[1])) {
  const applied = await migrate(process.env.DATABASE_URL, (m) => console.log(m));
  if (applied.length) console.log(`applied ${applied.length} migration(s)`);
  const app = await buildApp();
  const port = Number(process.env.PORT ?? 4100);
  await app.listen({ port, host: process.env.HOST ?? '127.0.0.1' });
  const bound = (app.server.address() as { port: number }).port;
  console.log(`quotation app on http://127.0.0.1:${bound}  (health: /health)`);
  const stop = async () => { await app.close(); const { closeDb } = await import('@bizcity/platform/db/client'); await closeDb(); process.exit(0); };
  process.on('SIGTERM', stop);
  process.on('SIGINT', stop);
}
