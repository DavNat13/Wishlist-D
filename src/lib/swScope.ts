// src/lib/swScope.ts
export interface SwClient {
  url: string
  focus: () => Promise<unknown>
  postMessage: (message: unknown) => void
}

export interface SwPushEvent {
  data?: { json: () => unknown }
  waitUntil: (promise: Promise<unknown>) => void
}

export interface SwNotificationClickEvent {
  notification: { close: () => void; data?: { url?: unknown; itemId?: unknown } }
  waitUntil: (promise: Promise<unknown>) => void
}

export interface SwScope {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>
  location: { origin: string }
  clients: {
    matchAll: (options: { type: string; includeUncontrolled: boolean }) => Promise<SwClient[]>
    openWindow: (url: string) => Promise<unknown>
  }
  registration: { showNotification: (title: string, options: NotificationOptions) => Promise<void> }
  skipWaiting: () => Promise<void>
  addEventListener: (type: string, listener: (event: never) => void) => void
}
