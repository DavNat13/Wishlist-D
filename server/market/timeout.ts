// server/market/timeout.ts
export const SOURCE_TIMEOUT_MS = Number(process.env.MARKET_SOURCE_TIMEOUT_MS ?? 9000)
export const STORE_TIMEOUT_MS = Math.max(1000, SOURCE_TIMEOUT_MS - 1500)

export function withTimeout<T>(promise: Promise<T>, ms: number, label = 'source'): Promise<T> {
  if (!Number.isFinite(ms) || ms <= 0) return promise
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout:${label}`)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (error: unknown) => {
        clearTimeout(timer)
        reject(error)
      },
    )
  })
}
