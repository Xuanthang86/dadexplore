export interface ImageKitConfig {
  privateKey?: string
  urlEndpoint?: string
  uploadFolder?: string
}

export interface ImageKitUploadResult {
  fileId: string
  url: string
  filePath: string
  name: string
  size: number
  width?: number
  height?: number
}

const IMAGEKIT_UPLOAD_URL = 'https://upload.imagekit.io/api/v1/files/upload'
const IMAGEKIT_API_BASE = 'https://api.imagekit.io/v1/files'

export function isImageKitConfigured(config: ImageKitConfig): boolean {
  return Boolean(config.privateKey && config.privateKey.trim().length > 0)
}

export function buildImageKitAuthHeader(privateKey: string): string {
  // ImageKit server-side REST API uses HTTP Basic Auth with privateKey as username and empty password.
  return `Basic ${btoa(`${privateKey.trim()}:`)}`
}

export function sanitizeUploadFolder(folder?: string): string {
  const raw = String(folder ?? '/dad-explore').trim()
  const cleaned = raw
    .replace(/\\/g, '/')
    .replace(/\.\./g, '')
    .split('/')
    .map(seg => seg.trim().replace(/[^a-zA-Z0-9._-]/g, ''))
    .filter(Boolean)
    .join('/')
  return cleaned ? `/${cleaned}` : '/dad-explore'
}

export function isSafeImageUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || !raw.trim()) return false
  try {
    const parsed = new URL(raw.trim())
    return parsed.protocol === 'https:'
  } catch {
    return false
  }
}

export const DEFAULT_IMAGEKIT_TRANSFORM = 'e-sharpen,q-90,f-auto'

export function applyImageKitQualityTransform(rawUrl: string): string {
  if (!isSafeImageUrl(rawUrl)) return rawUrl
  try {
    const parsed = new URL(rawUrl.trim())
    if (!parsed.hostname.endsWith('imagekit.io')) return parsed.toString()
    if (!parsed.searchParams.has('tr')) {
      parsed.searchParams.set('tr', DEFAULT_IMAGEKIT_TRANSFORM)
    }
    return parsed.toString()
  } catch {
    return rawUrl
  }
}

export function resolveMediaUrl(
  row: { key: string; url?: string | null },
  urlEndpoint?: string
): string {
  if (isSafeImageUrl(row.url)) return applyImageKitQualityTransform(row.url.trim())
  const cleanKey = String(row.key || '').replace(/^\/+/, '')
  if (urlEndpoint && isSafeImageUrl(urlEndpoint)) {
    const base = urlEndpoint.trim().replace(/\/+$/, '')
    return applyImageKitQualityTransform(`${base}/${cleanKey}`)
  }
  return `/api/media/${cleanKey}`
}

export async function uploadToImageKit(
  config: ImageKitConfig,
  params: {
    buffer: ArrayBuffer
    mime: string
    fileName: string
    folder?: string
    tags?: string[]
  }
): Promise<{ ok: true; data: ImageKitUploadResult } | { ok: false; error: string; status: number }> {
  const privateKey = config.privateKey?.trim()
  if (!privateKey) {
    return {
      ok: false,
      status: 503,
      error: 'ImageKit is not configured. Set IMAGEKIT_PRIVATE_KEY in Cloudflare Workers Secrets.',
    }
  }

  const form = new FormData()
  const blob = new Blob([params.buffer], { type: params.mime })
  form.append('file', blob, params.fileName)
  form.append('fileName', params.fileName)
  form.append('folder', sanitizeUploadFolder(params.folder ?? config.uploadFolder))
  form.append('useUniqueFileName', 'true')
  if (params.tags && params.tags.length > 0) {
    form.append('tags', params.tags.slice(0, 10).join(','))
  }

  const res = await fetch(IMAGEKIT_UPLOAD_URL, {
    method: 'POST',
    headers: {
      Authorization: buildImageKitAuthHeader(privateKey),
    },
    body: form,
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    let msg = `ImageKit upload failed (${res.status})`
    try {
      const parsed = JSON.parse(text) as { message?: string }
      if (parsed?.message) msg = parsed.message
    } catch {
      // keep generic status message
    }
    return { ok: false, status: res.status >= 400 && res.status < 600 ? res.status : 502, error: msg }
  }

  const payload = (await res.json()) as Record<string, unknown>
  const fileId = String(payload.fileId ?? '')
  const url = String(payload.url ?? '')
  const filePath = String(payload.filePath ?? params.fileName)
  if (!fileId || !isSafeImageUrl(url)) {
    return { ok: false, status: 502, error: 'ImageKit returned an unexpected response.' }
  }

  return {
    ok: true,
    data: {
      fileId,
      url: applyImageKitQualityTransform(url),
      filePath,
      name: String(payload.name ?? params.fileName),
      size: Number(payload.size ?? params.buffer.byteLength),
      width: typeof payload.width === 'number' ? payload.width : undefined,
      height: typeof payload.height === 'number' ? payload.height : undefined,
    },
  }
}

export async function deleteFromImageKit(
  privateKey: string | undefined,
  fileId: string
): Promise<{ ok: true } | { ok: false; error: string }> {
  const cleanKey = privateKey?.trim()
  const cleanId = String(fileId ?? '').trim()
  if (!cleanKey || !cleanId) return { ok: true }

  const res = await fetch(`${IMAGEKIT_API_BASE}/${encodeURIComponent(cleanId)}`, {
    method: 'DELETE',
    headers: {
      Authorization: buildImageKitAuthHeader(cleanKey),
    },
  })

  // Treat 404 as already deleted in ImageKit dashboard so DB cleanup can proceed cleanly.
  if (res.ok || res.status === 404) {
    return { ok: true }
  }
  return { ok: false, error: `ImageKit delete failed (${res.status})` }
}
