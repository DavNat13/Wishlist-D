// scripts/needs-build.mjs
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const output = join(root, 'dist', 'index.html')
const inputs = ['src', 'shared', 'public', 'index.html', 'vite.config.ts', 'package.json']

function newest(path) {
  if (!existsSync(path)) return 0
  const info = statSync(path)
  if (!info.isDirectory()) return info.mtimeMs
  return readdirSync(path).reduce((max, name) => Math.max(max, newest(join(path, name))), 0)
}

if (!existsSync(output)) process.exit(0)
const built = statSync(output).mtimeMs
const changed = inputs.some((input) => newest(join(root, input)) > built)
process.exit(changed ? 0 : 1)
