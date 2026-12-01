/**
 * Development seed: one tenant and three users in the core tables (users.role = an app role), and a session
 * ticket for each, signed by the core (signSession). Synthetic names only. Not for production: real users log in
 * through the core's login / SSO.
 *
 *   DATABASE_URL=… JWT_SECRET=… node src/dev-users.ts
 */
import pg from 'pg';
import { fileURLToPath } from 'node:url';
import { realpathSync } from 'node:fs';
import { signSession } from '@bizcity/platform/core/security/tokens';
import { ROLES } from './actions.ts';

export interface DevUser { id: string; name: string; role: string; token: string }

export async function seed(connectionString = process.env.DATABASE_URL!, tenantCode = 'demo'): Promise<{ tenantId: string; users: Record<'alice' | 'bob' | 'maria', DevUser> }> {
  const c = new pg.Client({ connectionString });
  await c.connect();
  try {
    const t = await c.query(`INSERT INTO tenants (id, code, name) VALUES ((SELECT coalesce(max(id), 0) + 1 FROM tenants), $1, $1)
      ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name RETURNING id::text`, [tenantCode]);
    const tenantId = t.rows[0].id as string;
    const people = [['alice', 'Alice (sales)', ROLES.salesperson], ['bob', 'Bob (sales)', ROLES.salesperson], ['maria', 'Maria (sales manager)', ROLES.manager]] as const;
    const users = {} as Record<'alice' | 'bob' | 'maria', DevUser>;
    for (const [key, name, role] of people) {
      const email = `${key}@${tenantCode}.example`;
      const u = await c.query(`INSERT INTO users (id, tenant_id, email, full_name, password_hash, role)
        VALUES ((SELECT coalesce(max(id), 0) + 1 FROM users), $1, $2, $3, '!', $4)
        ON CONFLICT (tenant_id, email) DO UPDATE SET full_name = EXCLUDED.full_name RETURNING id::text, session_version`, [tenantId, email, name, role]);
      const id = u.rows[0].id as string;
      users[key] = { id, name, role, token: await signSession({ sub: id, tid: tenantId, role, name, sv: u.rows[0].session_version }) };
    }
    return { tenantId, users };
  } finally { await c.end(); }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  const r = await seed();
  console.log(`tenant ${r.tenantId}`);
  for (const [k, u] of Object.entries(r.users)) console.log(`${k.padEnd(6)} ${u.role.padEnd(14)} Authorization: Bearer ${u.token}`);
  process.exit(0);
}
