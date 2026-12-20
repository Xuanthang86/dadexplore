import { SITE } from '../config'
/** Link WhatsApp có sẵn nội dung tin nhắn. */
export const wa = (msg: string) => `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(msg)}`
/** Xoá fbclid và các tham số theo dõi khỏi URL hiện tại. */
export function cleanUrl(href = location.href): string {
  const u = new URL(href)
  ;['fbclid', 'gclid', 'igshid'].forEach(k => u.searchParams.delete(k))
  return u.toString()
}
export async function sendLead(payload: Record<string, unknown>) {
  if (!SITE.webhook) return false
  try { const r = await fetch(SITE.webhook, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) }); return r.ok } catch { return false }
}
