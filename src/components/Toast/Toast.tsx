// src/components/Toast/Toast.tsx
import { CircleAlert, CircleCheck } from 'lucide-react'
import './Toast.css'

interface Message {
  id: number
  text: string
  kind: 'success' | 'error'
}

export function Toast({ message }: { message: Message }) {
  const Icon = message.kind === 'error' ? CircleAlert : CircleCheck
  return (
    <div className={`toast toast--${message.kind}`}>
      <Icon size={17} />
      {message.text}
    </div>
  )
}
