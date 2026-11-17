// server/tools/cleanImages.ts
import { getDb } from '../db/client.js'

const remove = process.argv.includes('--borrar')
const db = await getDb()

const orphans = await db.query<{ id: string; size: number }>(
  `select id, octet_length(data) as size from images
   where '/uploads/' || id not in (select image from items)
   and created_at < now() - interval '1 day'
   order by created_at`,
)

if (orphans.length === 0) {
  console.log('No hay imágenes sin usar.')
} else {
  console.log(`Imágenes que ningún artículo usa (${orphans.length}):`)
  for (const image of orphans) console.log(`  ${image.id} (${Math.round(Number(image.size) / 1024)} KB)`)
  if (remove) {
    await db.query('delete from images where id = any($1::text[])', [orphans.map((image) => image.id)])
    console.log('Borradas.')
  } else {
    console.log('Para borrarlas ejecuta: npm run imagenes -- --borrar')
  }
}

await db.close()
