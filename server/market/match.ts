// server/market/match.ts
import { normalize } from '../../shared/text.js'
import { ACCESSORIES, GENERIC, GROUPS, STOP, VARIANTS, isPlainName } from './vocab.js'

const UNITS = 'gb|tb|mb|mah|hz|mp|w|ml|l|kg|pulgadas|cm|mm|mt|m'
const UNIT = new RegExp(`^(\\d+(?:[.,]\\d+)?)(${UNITS})$`)
const UNIT_ONLY = new RegExp(`^(${UNITS})$`)

export interface Token {
  value: string
  weight: number
  unit: string | null
}

function joinUnits(words: string[]): string[] {
  const out: string[] = []
  for (const word of words) {
    const previous = out[out.length - 1]
    if (previous && /^\d+(?:[.,]\d+)?$/.test(previous) && UNIT_ONLY.test(word)) out[out.length - 1] = `${previous}${word}`
    else out.push(word)
  }
  return out
}

function weightOf(word: string, unit: string | null): number {
  if (/\d/.test(word) && /[a-z]/.test(word) && !unit && word.length >= 3) return 3
  if (unit || VARIANTS.has(word)) return 2.5
  if (/^\d+$/.test(word)) return 1.5
  return GENERIC.has(word) ? 0.4 : 1
}

export function tokens(text: string): Token[] {
  const cleaned = normalize(text)
    .replace(/\+/g, ' plus ')
    .replace(/["'()[\]/|,®™-]/g, ' ')
    .replace(/(\d)(ultra|plus|pro|max|mini|lite)\b/g, '$1 $2')
  const seen = new Set<string>()
  const list: Token[] = []
  for (const word of joinUnits(cleaned.split(/\s+/).filter(Boolean))) {
    if (STOP.has(word) || seen.has(word)) continue
    seen.add(word)
    const unit = UNIT.exec(word)?.[2] ?? null
    list.push({ value: word, unit, weight: weightOf(word, unit) })
  }
  return list
}

function sameModel(a: string, b: string): boolean {
  if (a === b) return true
  const [short, long] = a.length < b.length ? [a, b] : [b, a]
  return short.length >= 4 && /\d/.test(short) && long.startsWith(short) && /^[a-z]{1,3}$/.test(long.slice(short.length))
}

function has(list: Token[], token: Token): boolean {
  return list.some((other) => (token.weight === 3 ? sameModel(token.value, other.value) : token.value === other.value))
}

function recall(from: Token[], into: Token[]): number {
  const total = from.reduce((sum, token) => sum + token.weight, 0)
  const hit = from.reduce((sum, token) => sum + (has(into, token) ? token.weight : 0), 0)
  return total ? hit / total : 0
}

function unitConflicts(a: Token[], b: Token[]): number {
  return a.filter((left) => {
    if (!left.unit || left.unit === 'w' || left.unit === 'ml') return false
    const same = b.filter((right) => right.unit === left.unit)
    return same.length > 0 && !same.some((right) => right.value === left.value)
  }).length
}

function groupConflicts(a: Token[], b: Token[]): number {
  const values = (list: Token[]) => new Set(list.map((token) => token.value))
  const left = values(a)
  const right = values(b)
  return GROUPS.filter((group) => {
    const mine = group.filter((word) => left.has(word))
    const theirs = group.filter((word) => right.has(word))
    return mine.length > 0 && theirs.length > 0 && !theirs.some((word) => mine.includes(word))
  }).length
}

function missing(from: Token[], into: Token[], test: (token: Token) => boolean): number {
  return from.filter((token) => test(token) && !has(into, token)).length
}

export function similarity(wanted: string, candidate: string): number {
  const a = tokens(wanted)
  const b = tokens(candidate)
  if (!a.length || !b.length) return 0
  const core = tokens(candidate.replace(/\[[^\]]*\]/g, ' '))
  const anchored = core.some((token) => token.weight >= 2.5 && !VARIANTS.has(token.value) && has(a, token))
  const base = anchored ? Math.max(recall(a, b), recall(core, a)) : recall(a, b)
  const variant = missing(a, b, (token) => VARIANTS.has(token.value)) + missing(b, a, (token) => VARIANTS.has(token.value))
  const isName = (token: Token) => isPlainName(token.value)
  const renamed = Math.min(missing(a, b, isName), missing(core, a, isName))
  const accessory = b.some((token) => ACCESSORIES.has(token.value)) && !a.some((token) => ACCESSORIES.has(token.value))
  const penalty = 0.35 * (unitConflicts(a, b) + groupConflicts(a, b)) + 0.3 * variant + 0.2 * renamed
  return Math.max(0, Math.min(1, Number(((base - penalty) * (accessory ? 0.3 : 1)).toFixed(3))))
}

export const MATCH_THRESHOLD = 0.72

export function searchQueries(name: string): string[] {
  const list = tokens(name).filter((token) => /^[a-z0-9]+$/.test(token.value) && !GENERIC.has(token.value))
  const words = list.filter((token) => !token.unit).map((token) => token.value)
  const models = list.filter((token) => token.weight === 3).map((token) => token.value)
  const queries = [words.slice(0, 4).join(' '), [...words.slice(0, 1), ...models].join(' '), words.slice(0, 2).join(' ')]
  return [...new Set(queries.filter((query) => query.split(' ').length >= 2))].slice(0, 3)
}
