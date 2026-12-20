import { describe, expect, it } from 'vitest'
import { getLocalizedStops, STOP_LABELS_VI } from '../data/tours'
import { LANGUAGE_CONFIG } from './i18n'

describe('language registry and pure localization', () => {
  it('links Vietnamese -> VND and English -> USD by default', () => {
    expect(LANGUAGE_CONFIG.vi.defaultCurrency).toBe('VND')
    expect(LANGUAGE_CONFIG.en.defaultCurrency).toBe('USD')
  })

  it('localizes tour stops cleanly into Vietnamese and English', () => {
    const sample = { stops: ['Marble Mountains', 'Golden Bridge', 'Hoi An Ancient Town'] }
    expect(getLocalizedStops(sample, 'vi')).toEqual([
      STOP_LABELS_VI['Marble Mountains'],
      STOP_LABELS_VI['Golden Bridge'],
      STOP_LABELS_VI['Hoi An Ancient Town'],
    ])
    expect(getLocalizedStops(sample, 'en')).toEqual(sample.stops)
  })
})
