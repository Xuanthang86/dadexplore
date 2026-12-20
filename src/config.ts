// Thay bằng thông tin thật của DAD Explore trước khi deploy.
export const SITE = {
  name: 'DAD Explore Travel and Tours',
  url: 'https://dadexplore.com/',
  whatsapp: '84900000000', // số WhatsApp dạng quốc tế, không có dấu +
  email: 'hello@dadexplore.com',
  webhook: (import.meta.env.VITE_WEBHOOK_URL as string | undefined) || '',
  social: { Facebook: 'https://facebook.com/', Instagram: 'https://instagram.com/', TikTok: 'https://tiktok.com/' },
  subscribers: '900+'
}
