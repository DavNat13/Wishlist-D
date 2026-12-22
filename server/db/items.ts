// server/db/items.ts
import type { ItemInput } from '../routes/itemFields.js'
import type { Item } from '../types.js'
import type { Db } from './client.js'
import { toItem } from './rows.js'
import type { ItemRow } from './rows.js'

const FIELDS: Array<[keyof ItemInput, string, string?]> = [
  ['targetPrice', 'target_price'], ['paidPrice', 'paid_price'], ['savedAmount', 'saved_amount'],
  ['name', 'name'], ['price', 'price'], ['shipping', 'shipping'], ['quantity', 'quantity'], ['url', 'url'], ['image', 'image'],
  ['store', 'store'], ['categoryId', 'category_id'], ['favorite', 'favorite'], ['bought', 'bought'],
  ['boughtAt', 'bought_at'], ['targetDate', 'target_date'], ['notes', 'notes'], ['sizeSystem', 'size_system'],
  ['size', 'size'], ['productType', 'product_type'], ['specs', 'specs', '::jsonb'], ['tracking', 'tracking'], ['marketRef', 'market_ref'],
]

function values(data: ItemInput): unknown[] {
  return FIELDS.map(([key]) => (key === 'specs' ? JSON.stringify(data.specs) : data[key]))
}

export function isUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
}

export async function getItem(db: Db, id: string): Promise<Item | null> {
  if (!isUuid(id)) return null
  const rows = await db.query<ItemRow>('select * from items where id = $1', [id])
  return rows[0] ? toItem(rows[0]) : null
}

export async function insertItem(db: Db, id: string, data: ItemInput, createdAt?: string, updatedAt?: string): Promise<void> {
  const columns = ['id', ...FIELDS.map(([, column]) => column), 'created_at', 'updated_at']
  const marks = columns.map((_, index) => {
    const cast = FIELDS[index - 1]?.[2] ?? ''
    return `$${index + 1}${cast}`
  })
  const now = new Date().toISOString()
  await db.query(
    `insert into items (${columns.join(', ')}) values (${marks.join(', ')})`,
    [id, ...values(data), createdAt ?? now, updatedAt ?? createdAt ?? now],
  )
}

export async function updateItem(db: Db, id: string, data: ItemInput): Promise<void> {
  const sets = FIELDS.map(([, column, cast], index) => `${column} = $${index + 2}${cast ?? ''}`)
  await db.query(`update items set ${sets.join(', ')}, updated_at = now() where id = $1`, [id, ...values(data)])
}

export async function deleteItem(db: Db, id: string): Promise<boolean> {
  if (!isUuid(id)) return false
  const rows = await db.query('delete from items where id = $1 returning id', [id])
  return rows.length > 0
}

export async function recordPrice(db: Db, itemId: string, price: number, store: string, source: string): Promise<boolean> {
  if (!price) return false
  const last = await db.query<{ price: number }>(
    'select price from price_history where item_id = $1 order by recorded_at desc, id desc limit 1',
    [itemId],
  )
  if (last[0] && Number(last[0].price) === price) return false
  await db.query('insert into price_history (item_id, price, store, source) values ($1, $2, $3, $4)', [itemId, price, store, source])
  return true
}
