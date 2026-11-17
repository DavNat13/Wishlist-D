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
