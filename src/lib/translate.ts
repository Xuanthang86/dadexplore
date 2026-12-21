/**
 * Lightweight browser translation helper backed by MyMemory public API.
 * Falls back cleanly to the original text if offline or rate-limited.
 */
export async function translateText(
  text: string,
  fromLang: string,
  toLang: 'en' | 'vi'
): Promise<string> {
  const clean = text.trim()
  if (!clean) return ''
  const src = (fromLang || 'auto').toLowerCase()
  if (src === toLang) return clean

  // MyMemory supports 'autodetect' for unknown source languages or ISO-639-1 codes
  const pairSrc = src === 'other' || src === 'auto' ? 'autodetect' : src
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      clean.slice(0, 500)
    )}&langpair=${encodeURIComponent(`${pairSrc}|${toLang}`)}`
    const res = await fetch(url, { method: 'GET' })
    if (!res.ok) return clean
    const data = (await res.json()) as {
      responseStatus?: number
      responseData?: { translatedText?: string }
    }
    const translated = data?.responseData?.translatedText?.trim()
    if (
      data?.responseStatus === 200 &&
      translated &&
      !translated.toUpperCase().includes('MYMEMORY WARNING') &&
      !translated.toUpperCase().includes('INVALID LANGUAGE PAIR')
    ) {
      return translated
    }
    return clean
  } catch {
    return clean
  }
}
