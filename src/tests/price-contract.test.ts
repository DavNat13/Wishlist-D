// src/tests/price-contract.test.ts
import { expect, it } from 'vitest'
import { STATE_VERSION } from '../../server/db/state'
import { createSeed } from '../../server/store/seed'

it('publica la versión cuatro y valores iniciales de precios', () => {
  const seed = createSeed()
  expect(STATE_VERSION).toBe(4)
  expect(seed.version).toBe(4)
  for (const item of seed.items) {
    expect(item).toMatchObject({
      targetPrice: null, paidPrice: null, savedAmount: 0, priceKind: 'unknown',
      priceLabel: '', checkWarning: '', priceStats: null,
    })
  }
})
