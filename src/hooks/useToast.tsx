// src/hooks/useToast.tsx
import { createContext, useCallback, useContext, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { Toast } from '../components/Toast/Toast'

type Kind = 'success' | 'error'
interface Message {
  id: number
  text: string
  kind: Kind
}
interface ToastApi {
  push: (text: string, kind?: Kind) => void
}

const ToastContext = createContext<ToastApi | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<Message[]>([])

  const push = useCallback((text: string, kind: Kind = 'success') => {
    const id = Date.now() + Math.random()
    setMessages((current) => [...current, { id, text, kind }])
    setTimeout(() => {
      setMessages((current) => current.filter((message) => message.id !== id))
    }, 3200)
  }, [])

  const value = useMemo(() => ({ push }), [push])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {messages.map((message) => <Toast key={message.id} message={message} />)}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast fuera del provider')
  return context
}
