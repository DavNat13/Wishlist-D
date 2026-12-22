// server/db/migrations.ts
import type { Db } from './client.js'

const STEPS: string[] = [
  `create table settings (
    id integer primary key default 1 check (id = 1),
    currency text not null default 'CLP',
    monthly_budget integer not null default 0,
    theme text not null default 'light',
    notify_email text not null default '',
    updated_at timestamptz not null default now()
  );
  create table categories (
    id text primary key,
    name text not null,
    color text not null,
    favorite boolean not null default false,
    position integer not null default 0
  );
  create table items (
    id uuid primary key,
    name text not null,
    price integer not null default 0,
    quantity integer not null default 1,
    url text not null default '',
    image text not null default '',
    store text not null default '',
    category_id text not null default 'otros',
    favorite boolean not null default false,
    bought boolean not null default false,
    bought_at timestamptz,
    target_date text,
    notes text not null default '',
    size_system text not null default 'none',
    size text not null default '',
    product_type text not null default 'other',
    specs jsonb not null default '[]'::jsonb,
    tracking boolean not null default true,
    checked_at timestamptz,
    check_error text not null default '',
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );
  create table price_history (
    id bigserial primary key,
    item_id uuid not null references items(id) on delete cascade,
    price integer not null,
    store text not null default '',
    source text not null default 'manual',
    recorded_at timestamptz not null default now()
  );
  create index price_history_item on price_history (item_id, recorded_at);
  create table notifications (
    id bigserial primary key,
    item_id uuid references items(id) on delete set null,
    kind text not null,
    title text not null,
    body text not null default '',
    url text not null default '',
    read_at timestamptz,
    emailed_at timestamptz,
    created_at timestamptz not null default now()
  );
  create index notifications_recent on notifications (created_at desc);
  create table sessions (
    token_hash text primary key,
    expires_at timestamptz not null
  );
  create table images (
    id text primary key,
    mime text not null,
    data bytea not null,
    created_at timestamptz not null default now()
  );`,
  `alter table items add column market_ref text not null default '';
  alter table items add column normal_price integer;
  alter table items add column available boolean;
  create table offers (
    id bigserial primary key,
    item_id uuid not null references items(id) on delete cascade,
    store text not null,
    title text not null,
    price integer not null,
    normal_price integer,
    url text not null,
    image text not null default '',
    source text not null,
    score real not null default 0,
    available boolean not null default true,
    seen_at timestamptz not null default now(),
    unique (item_id, url)
  );
  create index offers_item on offers (item_id, price);`,
  `alter table offers add column seller text not null default '';
  alter table offers add column marketplace boolean not null default false;`,
  `alter table sessions add column created_at timestamptz not null default now();
  alter table sessions add column last_seen timestamptz not null default now();
  alter table sessions add column user_agent text not null default '';
  alter table sessions add column ip text not null default '';
  create table login_attempts (
    key text primary key,
    count integer not null default 0,
    until timestamptz not null
  );
  create table auth_state (
    id integer primary key default 1 check (id = 1),
    last_totp_step bigint not null default 0
  );`,
  '',
  `alter table items add column target_price integer;
  alter table items add column paid_price integer;
  alter table items add column saved_amount integer not null default 0;
  alter table items add column price_kind text not null default 'unknown';
  alter table items add column price_label text not null default '';
  alter table items add column target_notified_at timestamptz;
  alter table items add column check_warning text not null default '';
  alter table offers add column price_kind text not null default 'unknown';
  alter table offers add column price_label text not null default '';
  alter table settings add column last_weekly_at timestamptz;
  create table push_subscriptions (
    endpoint text primary key, p256dh text not null, auth text not null,
    user_agent text not null default '', created_at timestamptz not null default now(),
    last_ok_at timestamptz, failures integer not null default 0
  );
  create index items_tracking_due on items (checked_at asc nulls first) where tracking and not bought;
  create index notifications_unread on notifications (created_at desc) where read_at is null;
  create index notifications_pending_email on notifications (created_at) where emailed_at is null;`,
  `alter table items add column shipping integer;
  alter table offers add column shipping integer;
  create table offer_history (
    id bigserial primary key, item_id uuid not null references items(id) on delete cascade,
    store text not null, url text not null, price integer not null, shipping integer,
    recorded_at timestamptz not null default now()
  );
  create index offer_history_item on offer_history (item_id, url, recorded_at desc);`,
]

export async function migrate(db: Db): Promise<void> {
  await db.query('create table if not exists schema_migrations (version integer primary key, applied_at timestamptz not null default now())')
  await db.tx(async (tx) => {
    await tx.query('lock table schema_migrations in exclusive mode')
    const rows = await tx.query<{ version: number }>('select version from schema_migrations')
    const done = new Set(rows.map((row) => Number(row.version)))
    for (const [index, sql] of STEPS.entries()) {
      if (done.has(index + 1)) continue
      for (const statement of sql.split(/;\s*\n/).map((part) => part.trim()).filter(Boolean)) await tx.query(statement)
      await tx.query('insert into schema_migrations (version) values ($1)', [index + 1])
    }
  })
}
