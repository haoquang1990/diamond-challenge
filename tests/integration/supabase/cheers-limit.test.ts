// Story 080: up to 3 cheers a day from the same sender to the same person or household; the 4th is
// refused. Applies every migration on in-memory Postgres (PGlite) and calls as `authenticated`.
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const MIGRATIONS = import.meta.glob('../../../supabase/migrations/*.sql', { query: '?raw', import: 'default', eager: true }) as Record<string, string>;

const SUPABASE_STUB = `
create role anon nologin; create role authenticated nologin; create role service_role nologin bypassrls;
create schema auth; grant usage on schema auth to anon, authenticated, service_role;
create table auth.users (id uuid primary key, email text);
create function auth.uid() returns uuid language sql stable
  as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
grant execute on function auth.uid() to anon, authenticated, service_role;
grant usage on schema public to anon, authenticated, service_role;
alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
`;

/** Households: M (mine: users 2 and 3), F (my F1: user 4), X (a friend's: user 5). */
const U = (n: number) => `00000000-0000-0000-0000-00000000000${n}`;
const H = (c: string) => `10000000-0000-0000-0000-00000000000${c}`;
const [M, F, X] = ['a', 'f', 'b'].map(H) as [string, string, string];
let db: PGlite;

async function as<T>(n: number, fn: () => Promise<T>): Promise<T> {
  await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${U(n)}', false);`);
  try {
    return await fn();
  } finally {
    await db.exec('reset role;');
  }
}
const cheer = (n: number, from: string, to: string, toUser: string | null) =>
  as(n, () => db.query('insert into public.cheers (from_household_id, to_household_id, to_user_id, message) values ($1, $2, $3, $4)', [from, to, toUser, 'Cố lên!']));

beforeAll(async () => {
  db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of Object.keys(MIGRATIONS).sort()) await db.exec(MIGRATIONS[file] ?? '');
  for (const n of [2, 3, 4, 5]) {
    await db.query('insert into auth.users values ($1, $2)', [U(n), `u${n}`]);
    await db.query('insert into public.profiles (id, phone, must_change_password, display_name) values ($1, $2, false, $3)', [U(n), `+8491111111${n}`, `Người ${n}`]);
  }
  await db.query('insert into public.households (id) values ($1), ($2)', [M, X]);
  await db.query('insert into public.households (id, sponsor_household_id) values ($1, $2)', [F, M]);
  await db.query('insert into public.household_members (household_id, user_id) values ($1, $2), ($1, $3), ($4, $5), ($6, $7)', [M, U(2), U(3), F, U(4), X, U(5)]);
  await db.query(`insert into public.friendships (user_a, user_b, requested_by, status, accepted_at) values ($1, $2, $1, 'accepted', now())`, [U(2), U(5)]);
});
afterAll(async () => {
  await db.close();
});

describe('cheers a day', () => {
  it('the limit is 3', async () => {
    expect((await db.query<{ v: number }>('select public.cheers_per_day() as v')).rows[0]?.v).toBe(3);
  });
  it('lets my household cheer its F1 3 times, then refuses', async () => {
    for (let i = 0; i < 3; i++) await cheer(2, M, F, null);
    await expect(cheer(3, M, F, null)).rejects.toThrow(/already/);
  });
  it('lets me cheer a friend 3 times, then refuses', async () => {
    for (let i = 0; i < 3; i++) await cheer(2, M, X, U(5));
    await expect(cheer(2, M, X, U(5))).rejects.toThrow(/already/);
  });
  it('lets me cheer my spouse 3 times, then refuses', async () => {
    for (let i = 0; i < 3; i++) await cheer(2, M, M, U(3));
    await expect(cheer(2, M, M, U(3))).rejects.toThrow(/already/);
  });
});
