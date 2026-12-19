// src/tests/push-ui.test.ts
import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { PushToggle } from '../components/PushToggle/PushToggle'
import { ToastProvider } from '../hooks/useToast'
import { pushSupported, urlBase64ToUint8Array } from '../lib/push'

afterEach(() => vi.unstubAllGlobals())

describe('urlBase64ToUint8Array', () => {
  it('convierte base64url con y sin relleno', () => {
    expect(Array.from(urlBase64ToUint8Array('AQID'))).toEqual([1, 2, 3])
    expect(Array.from(urlBase64ToUint8Array('AQI'))).toEqual([1, 2])
    expect(Array.from(urlBase64ToUint8Array('-_8'))).toEqual([251, 255])
  })
})

describe('pushSupported', () => {
  it('exige serviceWorker, PushManager y Notification', () => {
    vi.stubGlobal('navigator', { serviceWorker: {} })
    vi.stubGlobal('window', { PushManager: function () {}, Notification: function () {} })
    expect(pushSupported()).toBe(true)
    vi.stubGlobal('window', { PushManager: function () {} })
    expect(pushSupported()).toBe(false)
  })
})

describe('PushToggle', () => {
  it('se renderiza en estado de carga dentro del panel', () => {
    const html = renderToStaticMarkup(h(ToastProvider, { children: h(PushToggle) }))
    expect(html).toContain('Avisos push')
    expect(html).not.toContain('No se pudieron activar los avisos')
  })
})
