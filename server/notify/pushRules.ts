// server/notify/pushRules.ts
export interface PushSubscriptionInput {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

export function parseSubscription(raw: unknown): PushSubscriptionInput | null {
  const data = raw as Partial<PushSubscriptionInput> | null
  const endpoint = typeof data?.endpoint === 'string' ? data.endpoint.trim() : ''
  const p256dh = typeof data?.keys?.p256dh === 'string' ? data.keys.p256dh : ''
  const auth = typeof data?.keys?.auth === 'string' ? data.keys.auth : ''
  if (!endpoint || endpoint.length > 1000) return null
  if (!/^https:\/\//i.test(endpoint) && !/^http:\/\/localhost(:\d+)?\//i.test(endpoint)) return null
  if (!/^[A-Za-z0-9_-]{16,200}$/.test(p256dh) || !/^[A-Za-z0-9_-]{16,200}$/.test(auth)) return null
  return { endpoint, keys: { p256dh, auth } }
}
