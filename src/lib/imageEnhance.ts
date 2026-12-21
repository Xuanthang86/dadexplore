export interface EnhanceOptions {
  /** Minimum target size on the longest side when upscaling small images. */
  minLongEdge?: number
  /** Maximum target size on the longest side to keep files sharp yet fast. */
  maxLongEdge?: number
  /** Maximum allowed upscale factor for small images so details remain natural. */
  maxUpscaleFactor?: number
  /** Subtle unsharp-mask strength (0 disables sharpening). */
  sharpenAmount?: number
  /** JPEG/WebP output quality (0..1). */
  quality?: number
}

export interface EnhancedImageResult {
  file: File
  enhanced: boolean
  width: number
  height: number
  originalWidth: number
  originalHeight: number
}

const ENHANCEABLE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif'])

function clampByte(v: number): number {
  if (v < 0) return 0
  if (v > 255) return 255
  return v
}

function hasTransparency(data: Uint8ClampedArray): boolean {
  // Sample every 16th pixel for fast alpha detection
  for (let i = 3; i < data.length; i += 64) {
    if (data[i] < 250) return true
  }
  return false
}

/**
 * Applies a subtle 3x3 unsharp-mask convolution kernel plus a mild
 * contrast & color clarity lift while preserving alpha transparency.
 */
function sharpenAndPolishImageData(imageData: ImageData, amount: number): void {
  const { width, height, data } = imageData
  if (width < 3 || height < 3 || amount <= 0) return

  const src = new Uint8ClampedArray(data)
  const centerWeight = 1 + 4 * amount
  const neighborWeight = -amount
  const contrast = 1.04
  const saturation = 1.05

  for (let y = 1; y < height - 1; y++) {
    const rowOffset = y * width * 4
    for (let x = 1; x < width - 1; x++) {
      const idx = rowOffset + x * 4
      const alpha = src[idx + 3]
      if (alpha === 0) continue

      const top = idx - width * 4
      const bottom = idx + width * 4
      const left = idx - 4
      const right = idx + 4

      let r =
        src[idx] * centerWeight +
        (src[top] + src[bottom] + src[left] + src[right]) * neighborWeight
      let g =
        src[idx + 1] * centerWeight +
        (src[top + 1] + src[bottom + 1] + src[left + 1] + src[right + 1]) * neighborWeight
      let b =
        src[idx + 2] * centerWeight +
        (src[top + 2] + src[bottom + 2] + src[left + 2] + src[right + 2]) * neighborWeight

      // Subtle contrast around midpoint
      r = (r - 128) * contrast + 128
      g = (g - 128) * contrast + 128
      b = (b - 128) * contrast + 128

      // Mild vibrance / saturation boost
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b
      r = lum + (r - lum) * saturation
      g = lum + (g - lum) * saturation
      b = lum + (b - lum) * saturation

      data[idx] = clampByte(Math.round(r))
      data[idx + 1] = clampByte(Math.round(g))
      data[idx + 2] = clampByte(Math.round(b))
    }
  }
}

async function decodeImage(file: File): Promise<{
  source: CanvasImageSource
  width: number
  height: number
  cleanup: () => void
}> {
  if (typeof createImageBitmap === 'function') {
    const bitmap = await createImageBitmap(file)
    return {
      source: bitmap,
      width: bitmap.width,
      height: bitmap.height,
      cleanup: () => bitmap.close(),
    }
  }

  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth,
        height: img.naturalHeight,
        cleanup: () => URL.revokeObjectURL(url),
      })
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Failed to decode uploaded image'))
    }
    img.src = url
  })
}

function replaceExtension(name: string, nextExt: string): string {
  const base = name.replace(/\.[^.]+$/, '').trim() || 'image'
  return `${base}.${nextExt}`
}

/**
 * Automatically enhances every image uploaded to the website:
 * - Smart upscaling for small images (up to 2x toward 1200px long edge)
 * - Safe Retina-friendly capping at 2400px long edge
 * - Subtle edge sharpening + contrast/saturation polish
 * - Preserves alpha transparency for PNG/WebP logos
 * - Falls back cleanly to the original file if canvas APIs are unavailable
 */
export async function enhanceImageForUpload(
  file: File,
  options: EnhanceOptions = {}
): Promise<EnhancedImageResult> {
  if (
    typeof document === 'undefined' ||
    !file ||
    !ENHANCEABLE_MIMES.has(file.type.toLowerCase())
  ) {
    return { file, enhanced: false, width: 0, height: 0, originalWidth: 0, originalHeight: 0 }
  }

  const minLongEdge = options.minLongEdge ?? 1200
  const maxLongEdge = options.maxLongEdge ?? 2400
  const maxUpscaleFactor = options.maxUpscaleFactor ?? 2
  const sharpenAmount = options.sharpenAmount ?? 0.25
  const quality = options.quality ?? 0.92

  let cleanup: (() => void) | null = null
  try {
    const decoded = await decodeImage(file)
    cleanup = decoded.cleanup
    const origW = decoded.width
    const origH = decoded.height
    if (!origW || !origH) {
      return { file, enhanced: false, width: origW, height: origH, originalWidth: origW, originalHeight: origH }
    }

    const longEdge = Math.max(origW, origH)
    let scale = 1
    if (longEdge < minLongEdge) {
      scale = Math.min(maxUpscaleFactor, minLongEdge / longEdge)
    } else if (longEdge > maxLongEdge) {
      scale = maxLongEdge / longEdge
    }

    const targetW = Math.max(1, Math.round(origW * scale))
    const targetH = Math.max(1, Math.round(origH * scale))

    const canvas = document.createElement('canvas')
    canvas.width = targetW
    canvas.height = targetH
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) {
      return { file, enhanced: false, width: origW, height: origH, originalWidth: origW, originalHeight: origH }
    }

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(decoded.source, 0, 0, targetW, targetH)

    // Keep convolution fast & safe on memory (<= ~6MP)
    const pixelCount = targetW * targetH
    let isTransparent = false
    if (pixelCount <= 6_000_000) {
      const imgData = ctx.getImageData(0, 0, targetW, targetH)
      isTransparent = hasTransparency(imgData.data)
      sharpenAndPolishImageData(imgData, sharpenAmount)
      ctx.putImageData(imgData, 0, 0)
    }

    const keepPng = isTransparent || file.type === 'image/png'
    const outMime = keepPng ? 'image/png' : file.type === 'image/jpeg' ? 'image/jpeg' : 'image/webp'
    const outExt = outMime === 'image/png' ? 'png' : outMime === 'image/jpeg' ? 'jpg' : 'webp'

    const blob = await new Promise<Blob | null>(resolve => {
      canvas.toBlob(resolve, outMime, keepPng ? undefined : quality)
    })

    if (!blob || blob.size === 0 || blob.size > 5 * 1024 * 1024) {
      // Fall back to original if canvas export fails or exceeds Worker 5MB upload limit
      return { file, enhanced: false, width: origW, height: origH, originalWidth: origW, originalHeight: origH }
    }

    const enhancedFile = new File([blob], replaceExtension(file.name, outExt), {
      type: outMime,
      lastModified: Date.now(),
    })

    return {
      file: enhancedFile,
      enhanced: true,
      width: targetW,
      height: targetH,
      originalWidth: origW,
      originalHeight: origH,
    }
  } catch {
    return { file, enhanced: false, width: 0, height: 0, originalWidth: 0, originalHeight: 0 }
  } finally {
    cleanup?.()
  }
}
