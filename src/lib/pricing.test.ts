import { describe, expect, it } from 'vitest'
import { estimateBookingPrice, getDiscountPercent, getPriceDisplay } from './pricing'

describe('pricing engine (fixed / discounted / contact)', () => {
  it('displays Contact with no numeric price when mode is contact', () => {
    const res = getPriceDisplay({ mode: 'contact', unit: 'package' }, 'USD', 'en')
    expect(res.isContact).toBe(true)
    expect(res.currentText).toBe('Contact')
    expect(res.originalText).toBeUndefined()
  })

  it('displays Vietnamese Liên hệ when mode is contact and lang is vi', () => {
    const res = getPriceDisplay({ mode: 'contact', unit: 'per_vehicle' }, 'VND', 'vi')
    expect(res.isContact).toBe(true)
    expect(res.currentText).toBe('Liên hệ')
  })

  it('displays original crossed-out price, sale price, and discount percentage', () => {
    const price = { mode: 'fixed' as const, unit: 'per_person' as const, originalAmountUsd: 60, amountUsd: 50 }
    expect(getDiscountPercent(price)).toBe(17)
    const display = getPriceDisplay(price, 'USD', 'en')
    expect(display.isContact).toBe(false)
    expect(display.originalText).toBe('$60')
    expect(display.currentText).toBe('$50')
    expect(display.discountPct).toBe(17)
  })

  it('calculates per-person estimate with child multiplier and promo discount', () => {
    const est = estimateBookingPrice({
      price: { mode: 'fixed', unit: 'per_person', originalAmountUsd: 60, amountUsd: 50, childMultiplier: 0.7 },
      adults: 2,
      children: 1,
      extrasUsd: 0,
      isWeekend: false,
      isHoliday: false,
      promoDiscountPct: 10,
      currency: 'USD',
    })
    expect(est.isContact).toBe(false)
    expect(est.subtotalUsd).toBe(135)
    expect(est.discountUsd).toBe(13.5)
    expect(est.totalUsd).toBe(121.5)
    expect(est.formattedOriginalTotal).toBe('$162')
  })

  it('never fabricates numeric total for contact pricing mode', () => {
    const est = estimateBookingPrice({
      price: { mode: 'contact', unit: 'package' },
      adults: 4,
      children: 0,
      extrasUsd: 0,
      isWeekend: true,
      isHoliday: true,
      currency: 'USD',
    })
    expect(est.isContact).toBe(true)
    expect(est.totalUsd).toBe(0)
  })
})
