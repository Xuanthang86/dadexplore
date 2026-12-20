import { describe, expect, it } from 'vitest'
import { cleanUrl } from './share'

describe('cleanUrl tracking sanitizer', () => {
  it('strips fbclid, aem_*, gclid, utm_*, and keeps normal params', () => {
    const dirty =
      'https://dadexplore.com/tours/ba-na-hills-day-tour?fbclid=IwAR123&aem_abc=456&utm_source=fb&gclid=789&lang=en#itinerary'
    const cleaned = cleanUrl(dirty)
    expect(cleaned).toBe('https://dadexplore.com/tours/ba-na-hills-day-tour?lang=en#itinerary')
  })
})
