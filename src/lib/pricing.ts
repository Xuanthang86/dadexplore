export type Currency = 'USD' | 'VND'

export type PriceMode = 'fixed' | 'contact'

export type PriceUnit = 'per_person' | 'per_vehicle' | 'package'

export interface ServicePrice {
  mode: PriceMode
  unit: PriceUnit
  /** Current selling price (or discounted price when originalAmountUsd is higher). Ignored when mode === 'contact'. */
  amountUsd?: number
  /** Optional original/list price shown struck-through when strictly greater than amountUsd. */
  originalAmountUsd?: number
  /** Optional child rate multiplier (e.g., 0.7 for 30% off child ticket). */
  childMultiplier?: number
  /** Optional weekend surcharge percentage (0-100). */
  weekendSurchargePct?: number
  /** Optional peak-season / holiday surcharge percentage (0-100). */
  holidaySurchargePct?: number
  /** Optional explicit VND override when displaying exact VND pricing. */
  overrideVnd?: number
  /** Marks reference price pending final confirmation by business owner. */
  needsConfirmation?: boolean
  /** Optional custom note (EN / VI). */
  noteEn?: string
  noteVi?: string
}

export const DEFAULT_USD_TO_VND = 25000

export function hasDiscount(price: ServicePrice): boolean {
  return (
    price.mode === 'fixed' &&
    typeof price.amountUsd === 'number' &&
    typeof price.originalAmountUsd === 'number' &&
    price.originalAmountUsd > price.amountUsd
  )
}

export function getDiscountPercent(price: ServicePrice): number {
  if (!hasDiscount(price) || !price.originalAmountUsd || !price.amountUsd) return 0
  return Math.round(((price.originalAmountUsd - price.amountUsd) / price.originalAmountUsd) * 100)
}

export function formatMoney(
  amountUsd: number,
  currency: Currency,
  usdToVnd = DEFAULT_USD_TO_VND,
  overrideVnd?: number
): string {
  if (currency === 'VND') {
    const vnd = overrideVnd ?? Math.round((amountUsd * usdToVnd) / 1000) * 1000
    return `${vnd.toLocaleString('vi-VN')}₫`
  }
  const rounded = Number.isInteger(amountUsd) ? amountUsd.toFixed(0) : amountUsd.toFixed(2)
  return `$${rounded}`
}

export function formatUnit(unit: PriceUnit, lang: 'en' | 'vi'): string {
  if (lang === 'vi') {
    switch (unit) {
      case 'per_person':
        return '/khách'
      case 'per_vehicle':
        return '/xe'
      case 'package':
        return '/gói'
    }
  }
  switch (unit) {
    case 'per_person':
      return '/pax'
    case 'per_vehicle':
      return '/car'
    case 'package':
      return '/package'
  }
}

export interface FormattedPriceDisplay {
  isContact: boolean
  label: string
  currentText: string
  originalText?: string
  discountPct: number
  unitText: string
  needsConfirmation: boolean
}

export function getPriceDisplay(
  price: ServicePrice,
  currency: Currency,
  lang: 'en' | 'vi',
  usdToVnd = DEFAULT_USD_TO_VND
): FormattedPriceDisplay {
  if (price.mode === 'contact' || typeof price.amountUsd !== 'number') {
    return {
      isContact: true,
      label: lang === 'vi' ? 'Liên hệ' : 'Contact for price',
      currentText: lang === 'vi' ? 'Liên hệ' : 'Contact',
      discountPct: 0,
      unitText: '',
      needsConfirmation: false,
    }
  }
  const unitText = formatUnit(price.unit, lang)
  const currentText = formatMoney(price.amountUsd, currency, usdToVnd, price.overrideVnd)
  const discounted = hasDiscount(price)
  const originalText = discounted && price.originalAmountUsd
    ? formatMoney(price.originalAmountUsd, currency, usdToVnd)
    : undefined
  const prefix = lang === 'vi' ? 'Từ ' : 'From '
  return {
    isContact: false,
    label: `${prefix}${currentText}${unitText}`,
    currentText,
    originalText,
    discountPct: getDiscountPercent(price),
    unitText,
    needsConfirmation: Boolean(price.needsConfirmation),
  }
}

export interface EstimateInput {
  price: ServicePrice
  adults: number
  children: number
  extrasUsd: number
  isWeekend: boolean
  isHoliday: boolean
  promoDiscountPct?: number
  currency: Currency
  usdToVnd?: number
}

export interface EstimateLineItem {
  key: string
  labelEn: string
  labelVi: string
  amountUsd: number
}

export interface PriceEstimate {
  isContact: boolean
  items: EstimateLineItem[]
  subtotalUsd: number
  discountUsd: number
  totalUsd: number
  originalTotalUsd?: number
  formattedTotal: string
  formattedOriginalTotal?: string
  needsConfirmation: boolean
}

export function estimateBookingPrice(input: EstimateInput): PriceEstimate {
  const rate = input.usdToVnd ?? DEFAULT_USD_TO_VND
  if (input.price.mode === 'contact' || typeof input.price.amountUsd !== 'number') {
    return {
      isContact: true,
      items: [],
      subtotalUsd: 0,
      discountUsd: 0,
      totalUsd: 0,
      formattedTotal: 'Contact',
      needsConfirmation: true,
    }
  }

  const adults = Math.max(0, input.adults)
  const children = Math.max(0, input.children)
  const baseUnit = input.price.amountUsd
  const origUnit = hasDiscount(input.price) ? input.price.originalAmountUsd! : baseUnit
  const childMult = input.price.childMultiplier ?? 1

  const items: EstimateLineItem[] = []
  let baseTotal = 0
  let originalBase = 0

  if (input.price.unit === 'per_person') {
    const adultSum = adults * baseUnit
    baseTotal += adultSum
    originalBase += adults * origUnit
    items.push({
      key: 'adults',
      labelEn: `Adults (${adults} × $${baseUnit})`,
      labelVi: `Người lớn (${adults} × $${baseUnit})`,
      amountUsd: adultSum,
    })
    if (children > 0) {
      const childPrice = Math.round(baseUnit * childMult * 100) / 100
      const childSum = children * childPrice
      baseTotal += childSum
      originalBase += children * Math.round(origUnit * childMult * 100) / 100
      items.push({
        key: 'children',
        labelEn: `Children (${children} × $${childPrice})`,
        labelVi: `Trẻ em (${children} × $${childPrice})`,
        amountUsd: childSum,
      })
    }
  } else {
    baseTotal = baseUnit
    originalBase = origUnit
    items.push({
      key: 'base',
      labelEn: input.price.unit === 'per_vehicle' ? 'Private vehicle rate' : 'Package starting rate',
      labelVi: input.price.unit === 'per_vehicle' ? 'Giá thuê xe riêng' : 'Giá gói khởi điểm',
      amountUsd: baseUnit,
    })
  }

  let subtotal = baseTotal
  if (input.isWeekend && (input.price.weekendSurchargePct ?? 0) > 0) {
    const fee = Math.round(((baseTotal * input.price.weekendSurchargePct!) / 100) * 100) / 100
    subtotal += fee
    originalBase += fee
    items.push({
      key: 'weekend',
      labelEn: `Weekend surcharge (+${input.price.weekendSurchargePct}%)`,
      labelVi: `Phụ thu cuối tuần (+${input.price.weekendSurchargePct}%)`,
      amountUsd: fee,
    })
  }
  if (input.isHoliday && (input.price.holidaySurchargePct ?? 0) > 0) {
    const fee = Math.round(((baseTotal * input.price.holidaySurchargePct!) / 100) * 100) / 100
    subtotal += fee
    originalBase += fee
    items.push({
      key: 'holiday',
      labelEn: `Holiday surcharge (+${input.price.holidaySurchargePct}%)`,
      labelVi: `Phụ thu ngày lễ (+${input.price.holidaySurchargePct}%)`,
      amountUsd: fee,
    })
  }

  if (input.extrasUsd > 0) {
    subtotal += input.extrasUsd
    originalBase += input.extrasUsd
    items.push({
      key: 'extras',
      labelEn: 'Optional services',
      labelVi: 'Dịch vụ bổ sung',
      amountUsd: input.extrasUsd,
    })
  }

  const promoPct = Math.min(100, Math.max(0, input.promoDiscountPct ?? 0))
  const promoDiscount = promoPct > 0 ? Math.round(((subtotal * promoPct) / 100) * 100) / 100 : 0
  if (promoDiscount > 0) {
    items.push({
      key: 'promo',
      labelEn: `Promotion (-${promoPct}%)`,
      labelVi: `Khuyến mãi (-${promoPct}%)`,
      amountUsd: -promoDiscount,
    })
  }

  const totalUsd = Math.max(0, Math.round((subtotal - promoDiscount) * 100) / 100)
  const showOriginal = originalBase > totalUsd

  return {
    isContact: false,
    items,
    subtotalUsd: Math.round(subtotal * 100) / 100,
    discountUsd: promoDiscount,
    totalUsd,
    originalTotalUsd: showOriginal ? Math.round(originalBase * 100) / 100 : undefined,
    formattedTotal: formatMoney(totalUsd, input.currency, rate),
    formattedOriginalTotal: showOriginal ? formatMoney(originalBase, input.currency, rate) : undefined,
    needsConfirmation: Boolean(input.price.needsConfirmation),
  }
}

export function isWeekendDate(dateStr: string): boolean {
  if (!dateStr) return false
  const parsed = new Date(`${dateStr}T12:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return false
  const day = parsed.getUTCDay()
  return day === 0 || day === 6
}
