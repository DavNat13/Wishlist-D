// scripts/clean-uploads.mjs
import { existsSync, readdirSync, readFileSync, unlinkSync } from 'node:fs'
import { join } from 'node:path'

const data = join(process.cwd(), 'data')
const uploads = join(data, 'uploads')
const backups = join(data, 'backups')
const remove = process.argv.includes('--borrar')

function sources() {
  const files = [join(data, 'wishlist.json')]
  if (existsSync(backups)) {
    for (const name of readdirSync(backups)) if (name.endsWith('.json')) files.push(join(backups, name))
  }
  return files.filter((file) => existsSync(file))
}

const used = new Set()
for (const file of sources()) {
  for (const match of readFileSync(file, 'utf8').matchAll(/\/uploads\/([\w.-]+)/g)) used.add(match[1])
}

const orphans = existsSync(uploads)
  ? readdirSync(uploads).filter((name) => !name.startsWith('.') && !used.has(name))
  : []

if (orphans.length === 0) {
  console.log('No hay imágenes sin usar.')
  process.exit(0)
}

console.log(`Imágenes que ningún artículo ni respaldo usa (${orphans.length}):`)
for (const name of orphans) console.log(`  ${name}`)

if (!remove) {
  console.log('Para borrarlas ejecuta: npm run imagenes -- --borrar')
  process.exit(0)
}

for (const name of orphans) unlinkSync(join(uploads, name))
console.log('Borradas.')
