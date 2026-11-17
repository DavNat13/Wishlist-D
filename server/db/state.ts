// server/db/state.ts
import type { Category, Settings, State } from '../types.js'
import type { Db } from './client.js'
import { toCategory, toItem, toTheme } from './rows.js'
import type { CategoryRow, ItemRow, SettingsRow } from './rows.js'

export const STATE_VERSION = 3

export async function loadCategories(db: Db): Promise<Category[]> {
  const rows = await db.query<CategoryRow>('select * from categories order by position, name')
  return rows.map(toCategory)
}

export async function loadState(db: Db): Promise<State> {
  const [settings] = await db.query<SettingsRow>('select * from settings where id = 1')
  const categories = await loadCategories(db)
  const items = await db.query<ItemRow>(
    `select i.*, b.store as best_store, b.price as best_price, b.url as best_url
     from items i left join lateral (
       select o.store, o.price, o.url from offers o
       where o.item_id = i.id and o.available and split_part(o.url, '/', 3) <> split_part(i.url, '/', 3)
       order by o.price asc limit 1
     ) b on true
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
