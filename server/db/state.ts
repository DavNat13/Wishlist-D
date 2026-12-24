// server/db/state.ts
import type { Category, Settings, State } from '../types.js'
import type { Db } from './client.js'
import { toCategory, toItem, toTheme } from './rows.js'
import type { CategoryRow, ItemRow, SettingsRow } from './rows.js'

export const STATE_VERSION = 4

export async function loadCategories(db: Db): Promise<Category[]> {
  const rows = await db.query<CategoryRow>('select * from categories order by position, name')
  return rows.map(toCategory)
}

export async function loadState(db: Db): Promise<State> {
  const [settings] = await db.query<SettingsRow>('select * from settings where id = 1')
  const categories = await loadCategories(db)
  const items = await db.query<ItemRow>(
    `select i.*, b.store as best_store, b.price as best_price, b.url as best_url, b.title as best_title,
       b.normal_price as best_normal_price, b.price_kind as best_price_kind, b.price_label as best_price_label,
       b.shipping as best_shipping,
       s.min_price, s.max_price, s.avg_price, s.samples, s.min_store,
       m.median_price, l.lowest_price, l.lowest_at, l.insight_samples
     from items i left join lateral (
       select o.store, o.title, o.price, o.url, o.normal_price, o.price_kind, o.price_label, o.shipping from offers o
       where o.item_id = i.id and o.available and split_part(o.url, '/', 3) <> split_part(i.url, '/', 3)
       order by (o.price + coalesce(o.shipping, 0)) asc, o.price asc limit 1
     ) b on true
     left join lateral (
       select min(h.price)::int as min_price, max(h.price)::int as max_price,
         round(avg(h.price))::int as avg_price, count(*)::int as samples,
         (select h2.store from price_history h2
          where h2.item_id = i.id and h2.recorded_at > now() - interval '90 days'
          order by h2.price asc, h2.recorded_at desc limit 1) as min_store
       from price_history h where h.item_id = i.id and h.recorded_at > now() - interval '90 days'
     ) s on true
     left join lateral (
       select round(percentile_cont(0.5) within group (order by h.price))::int as median_price
       from price_history h where h.item_id = i.id and h.recorded_at > now() - interval '90 days'
     ) m on true
     left join lateral (
       select h.price::int as lowest_price, h.recorded_at as lowest_at,
         (select count(*)::int from price_history h3 where h3.item_id = i.id) as insight_samples
       from price_history h where h.item_id = i.id
       order by h.price asc, h.recorded_at desc limit 1
     ) l on true
     order by i.created_at desc`,
  )
  return {
    version: STATE_VERSION,
    settings: {
      currency: 'CLP',
      monthlyBudget: Number(settings?.monthly_budget ?? 0),
      theme: toTheme(settings?.theme ?? 'light'),
      categories,
    },
    items: items.map(toItem),
  }
}

export async function insertCategory(db: Db, category: Category): Promise<void> {
  await db.query(
    'insert into categories (id, name, color, favorite, position) values ($1, $2, $3, $4, $5) on conflict (id) do nothing',
    [category.id, category.name, category.color, category.favorite, category.order],
  )
}

export async function replaceCategories(db: Db, categories: Category[]): Promise<void> {
  await db.tx(async (tx) => {
    for (const category of categories) {
      await tx.query(
        `insert into categories (id, name, color, favorite, position) values ($1, $2, $3, $4, $5)
         on conflict (id) do update set name = excluded.name, color = excluded.color,
         favorite = excluded.favorite, position = excluded.position`,
        [category.id, category.name, category.color, category.favorite, category.order],
      )
    }
    await tx.query(
      'delete from categories where not (id = any($1::text[])) and id not in (select distinct category_id from items)',
      [categories.map((category) => category.id)],
    )
  })
}

export async function updateSettings(db: Db, patch: Partial<Pick<Settings, 'monthlyBudget' | 'theme'>>): Promise<void> {
  await db.query(
    `update settings set monthly_budget = coalesce($1, monthly_budget), theme = coalesce($2, theme), updated_at = now() where id = 1`,
    [patch.monthlyBudget ?? null, patch.theme ?? null],
  )
}
