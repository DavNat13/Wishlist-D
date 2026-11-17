// scripts/check-lines.mjs
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'

const root = process.cwd()
const MAX = 150
const skip = new Set(['node_modules', 'dist', '.git', 'data', 'coverage', '.vite'])
const exts = new Set(['.ts', '.tsx', '.js', '.mjs', '.cjs', '.css', '.html', '.bat'])
const errors = []

function header(rel, ext) {
  if (ext === '.css') return `/* ${rel} */`
  if (ext === '.html') return `<!-- ${rel} -->`
  if (ext === '.bat') return `REM ${rel}`
  return `// ${rel}`
}

function isComment(line) {
  const t = line.trim()
  if (!t) return false
  if (t.startsWith('//') || t.startsWith('/*') || t.startsWith('{/*') || t.startsWith('<!--')) return true
  if (t.startsWith('*/')) return true
  return /^\*\s+(?!\{)/.test(t)
}

function check(full, ext) {
  const rel = relative(root, full).split(sep).join('/')
  const lines = readFileSync(full, 'utf8').split(/\r?\n/)
  if (lines[lines.length - 1] === '') lines.pop()
  if (lines.length > MAX) errors.push(`${rel}: ${lines.length} lineas (max ${MAX})`)
  const expected = header(rel, ext)
  if (lines[0] !== expected) errors.push(`${rel}: linea 1 debe ser "${expected}"`)
  for (let i = 1; i < lines.length; i++) {
    if (isComment(lines[i])) errors.push(`${rel}:${i + 1}: comentario no permitido`)
  }
}

function walk(dir) {
  for (const name of readdirSync(dir)) {
    if (skip.has(name)) continue
    const full = join(dir, name)
    const st = statSync(full)
    if (st.isDirectory()) {
      walk(full)
      continue
    }
    const ext = name.slice(name.lastIndexOf('.'))
    if (exts.has(ext)) check(full, ext)
  }
}

walk(root)

if (errors.length) {
  console.error('check-lines: fallo')
  for (const error of errors) console.error(`  ${error}`)
  process.exit(1)
}

console.log('check-lines: ok')
