import type { Review } from '../data/reviews'
import type { Lang } from './i18n'

const COUNTRY_LABELS_VI: Record<string, string> = {
  vietnam: 'Việt Nam',
  'united states': 'Mỹ',
  usa: 'Mỹ',
  poland: 'Ba Lan',
  malaysia: 'Malaysia',
  singapore: 'Singapore',
  australia: 'Úc',
  'united kingdom': 'Anh',
  uk: 'Anh',
  'south korea': 'Hàn Quốc',
  korea: 'Hàn Quốc',
  japan: 'Nhật Bản',
  canada: 'Canada',
  france: 'Pháp',
  germany: 'Đức',
  spain: 'Tây Ban Nha',
  'spanish-speaking guests': 'Du khách Tây Ban Nha',
  'chinese-speaking family': 'Gia đình nói tiếng Trung',
  'after-tour message': 'Tin nhắn sau chuyến đi',
}

const AUTHOR_LABELS_VI: Record<string, string> = {
  'private 4-day family group': 'Nhóm gia đình (Tour riêng 4 ngày)',
  'after-trip message': 'Tin nhắn sau chuyến đi',
  'couple (2 guests)': 'Cặp đôi (2 khách)',
  'marcin (group of 4)': 'Marcin (Nhóm 4 khách)',
}

export function cleanReviewText(raw: string, lang: Lang): string {
  if (!raw) return ''
  let text = raw
    .trim()
    .replace(/\s*\((?:đã dịch|dịch|translated)\)\s*$/i, '')
    .trim()
  if (lang === 'vi') {
    text = text.replace(/,\s*và(?=$|[^a-zA-ZÀ-ỹ])/gi, ' và')
  }
  return text
}

export function formatReviewAuthor(review: Pick<Review, 'name' | 'country'>, lang: Lang): string {
  const rawName = (review.name || '').trim()
  const rawCountry = (review.country || '').trim()
  if (lang !== 'vi') {
    return `${rawName}${rawCountry ? `, ${rawCountry}` : ''}`
  }
  const name = AUTHOR_LABELS_VI[rawName.toLowerCase()] ?? rawName
  const country = rawCountry ? COUNTRY_LABELS_VI[rawCountry.toLowerCase()] ?? rawCountry : ''
  return `${name}${country ? `, ${country}` : ''}`
}

/**
 * Checks whether a review is the canonical Kosmo! Malaysia newspaper feature.
 */
export function isCanonicalKosmo(r: Review): boolean {
  return String(r.id || '').startsWith('press-kosmo')
}

/**
 * Checks whether a review is a legacy duplicate of the Kosmo! Malaysia press card
 * (for example, seeded earlier as "Gia đình, Malaysia - City Tours" via WhatsApp).
 */
export function isLegacyDupKosmo(r: Review, hasCanonicalPress = true): boolean {
  if (isCanonicalKosmo(r)) return false
  const img = String(r.imageUrl || '').toLowerCase()
  const name = String(r.name || '').trim()
  const country = String(r.country || '').toLowerCase()
  const textCombined = `${r.text || ''} ${r.textVi || ''}`.toLowerCase()
  const channel = String(r.channel || '').toLowerCase()

  if (img.includes('ccd0fbc7') || img.includes('b_o_malaysia')) {
    return true
  }

  const mentionsKosmoArticle =
    textCombined.includes('kosmo') ||
    textCombined.includes('percutianku') ||
    textCombined.includes('5 hari di da nang')

  if (mentionsKosmoArticle && Boolean(r.imageUrl) && hasCanonicalPress) {
    return true
  }

  const looksLikeLegacyGiaDinhMalaysia =
    hasCanonicalPress &&
    Boolean(r.imageUrl) &&
    Boolean(r.isHighlight) &&
    /^gia\s*(đình|dinh)$/i.test(name) &&
    country.includes('malaysia') &&
    r.category === 'City Tours' &&
    (!channel || channel.includes('whatsapp'))

  return looksLikeLegacyGiaDinhMalaysia
}

/**
 * Filters out sample reviews, legacy Kosmo duplicates, and duplicate image URLs
 * while always preferring canonical press entries first.
 */
export function cleanReviewsList(items: Review[]): Review[] {
  const hasCanonicalPress = items.some(
    r => isCanonicalKosmo(r) && !r.isSample && !String(r.id).startsWith('sample-')
  )

  const filtered = items.filter(
    r =>
      !r.isSample &&
      !String(r.id).startsWith('sample-') &&
      !isLegacyDupKosmo(r, hasCanonicalPress)
  )

  // Sort canonical press items before others during deduplication so we always keep the canonical entry
  const seenIds = new Set<string>()
  const seenImages = new Set<string>()
  const orderedForDedup = [...filtered].sort(
    (a, b) => Number(isCanonicalKosmo(b)) - Number(isCanonicalKosmo(a))
  )
  const keptIds = new Set<string>()

  for (const r of orderedForDedup) {
    if (seenIds.has(r.id)) continue
    const normalizedImg = String(r.imageUrl || '').trim().toLowerCase()
    if (normalizedImg && seenImages.has(normalizedImg)) continue
    seenIds.add(r.id)
    if (normalizedImg) seenImages.add(normalizedImg)
    keptIds.add(r.id)
  }

  // Preserve original display order (highlight first is handled by callers)
  // Normalize legacy My Son review category when loaded from older databases.
  return filtered
    .filter(r => {
      if (!keptIds.has(r.id)) return false
      keptIds.delete(r.id)
      return true
    })
    .map(r =>
      r.id === 'rev-france-myson' && r.category === 'Hoi An'
        ? { ...r, category: 'My Son Sanctuary' }
        : r
    )
}

export function sortHighlightFirst(items: Review[]): Review[] {
  return [...items].sort((a, b) => Number(Boolean(b.isHighlight)) - Number(Boolean(a.isHighlight)))
}

export function isPressBanner(r: Review): boolean {
  const img = String(r.imageUrl || '').toLowerCase()
  const channel = String(r.channel || '').toLowerCase()
  return (
    Boolean(r.imageUrl) &&
    Boolean(r.isHighlight) &&
    (isCanonicalKosmo(r) ||
      img.includes('ccd0fbc7') ||
      img.includes('b_o_malaysia') ||
      channel.includes('press'))
  )
}
