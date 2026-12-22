// shared/text.ts
const SPORT = ['running', 'training', 'futbol', 'trekking', 'trail', 'ciclismo', 'gym', 'gimnasio', 'deportivo', 'deportiva', 'natacion', 'yoga', 'crossfit']

export function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function isSport(input: string): boolean {
  const text = normalize(input)
  return SPORT.some((word) => text.includes(word))
}

const ENTITIES: Record<string, string> = {
  quot: '"', amp: '&', apos: "'", lt: '<', gt: '>', nbsp: ' ', ordm: 'º', ordf: 'ª',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', uuml: 'ü', ntilde: 'ñ',
  iexcl: '¡', iquest: '¿', deg: '°', euro: '€', ndash: '–', mdash: '—', hellip: '…',
}

function decodeOnce(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name: string) => ENTITIES[name.toLowerCase()] ?? match)
}

export function decodeEntities(text: string): string {
  let current = text
  for (let pass = 0; pass < 3; pass += 1) {
    const next = decodeOnce(current)
    if (next === current) break
    current = next
  }
  return current
}
