// server/routes/push.ts
import { Router } from 'express'
import { vapid } from '../config.js'
import { getDb } from '../db/client.js'
import { pushEnabled, removeSubscription, saveSubscription } from '../notify/push.js'
import { parseSubscription } from '../notify/pushRules.js'

export const pushRouter = Router()

pushRouter.get('/push/config', (_req, res) => {
  const enabled = pushEnabled()
  res.json({ enabled, publicKey: enabled ? vapid.publicKey : '' })
})

pushRouter.post('/push/subscribe', async (req, res) => {
  const subscription = parseSubscription(req.body?.subscription ?? req.body)
  if (!subscription) {
    res.status(400).json({ error: 'invalid_subscription' })
    return
  }
  try {
    const db = await getDb()
    await saveSubscription(db, subscription, String(req.headers['user-agent'] ?? '').slice(0, 200))
    res.json({ ok: true })
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (message === 'host_not_allowed') {
      res.status(400).json({ error: 'endpoint_not_allowed' })
      return
    }
    if (message === 'too_many_subscriptions') {
      res.status(400).json({ error: 'too_many_subscriptions' })
      return
    }
    throw error
  }
})

pushRouter.post('/push/unsubscribe', async (req, res) => {
  const endpoint = typeof req.body?.endpoint === 'string' ? req.body.endpoint : ''
  if (!endpoint || endpoint.length > 1000) {
    res.status(400).json({ error: 'invalid_endpoint' })
    return
  }
  await removeSubscription(await getDb(), endpoint)
  res.json({ ok: true })
})
