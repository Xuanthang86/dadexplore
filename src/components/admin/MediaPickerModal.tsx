import { useEffect, useState } from 'react'
import { fetchAdminMedia, uploadAdminMedia } from '../../lib/api'
import { useI18n } from '../../lib/i18n'
import type { MediaAssetItem } from '../../lib/types'

const BUILTIN_IMAGES: { url: string; labelVi: string; labelEn: string }[] = [
  { url: '/images/hero-danang.webp', labelVi: 'Đà Nẵng (Cầu Rồng)', labelEn: 'Da Nang Hero' },
  { url: '/images/danang-city.webp', labelVi: 'Nội thành Đà Nẵng', labelEn: 'Da Nang City' },
  { url: '/images/bana-hills.webp', labelVi: 'Cầu Vàng Bà Nà Hills', labelEn: 'Ba Na Hills' },
  { url: '/images/french-village.webp', labelVi: 'Làng Pháp Bà Nà', labelEn: 'French Village' },
  { url: '/images/hoian-town.webp', labelVi: 'Phố cổ Hội An', labelEn: 'Hoi An Ancient Town' },
  { url: '/images/cam-thanh.webp', labelVi: 'Rừng dừa Cẩm Thanh', labelEn: 'Cam Thanh Coconut' },
  { url: '/images/hue-haivan.webp', labelVi: 'Đèo Hải Vân - Huế', labelEn: 'Hai Van Pass - Hue' },
  { url: '/images/central-hue.webp', labelVi: 'Đại Nội Huế', labelEn: 'Hue Imperial City' },
  { url: '/images/marble-mountains.webp', labelVi: 'Ngũ Hành Sơn', labelEn: 'Marble Mountains' },
  { url: '/images/incense-village.webp', labelVi: 'Làng hương', labelEn: 'Incense Village' },
  { url: '/images/fleet-cars.webp', labelVi: 'Đội xe riêng', labelEn: 'Private Cars Fleet' },
  { url: '/images/custom-sunrise.webp', labelVi: 'Bình minh miền Trung', labelEn: 'Central Sunrise' },
]

export function MediaPickerModal({
  onSelect,
  onClose,
}: {
  onSelect: (url: string) => void
  onClose: () => void
}) {
  const { lang } = useI18n()
  const [items, setItems] = useState<MediaAssetItem[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetchAdminMedia().then(res => {
      if (res.ok && res.data?.items) setItems(res.data.items)
    })
  }, [])

  const handleUpload = async (file: File | null) => {
    if (!file) return
    setError('')
    setUploading(true)
    const res = await uploadAdminMedia(file, { category: 'general' })
    setUploading(false)
    if (!res.ok || !res.data?.url) {
      setError(
        res.error ||
          (lang === 'vi' ? 'Tải ảnh thất bại. Vui lòng thử lại.' : 'Upload failed. Please try again.')
      )
      return
    }
    onSelect(res.data.url)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-sand bg-white p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-3">
          <h3 className="font-serif text-xl font-bold text-teal-dark">
            {lang === 'vi' ? 'Chọn ảnh từ thư viện hoặc thiết bị' : 'Pick from library or upload'}
          </h3>
          <div className="flex items-center gap-2">
            <label className="cursor-pointer rounded-full bg-teal px-4 py-2 text-sm font-bold text-white transition hover:bg-teal-dark">
              {uploading
                ? lang === 'vi'
                  ? 'Đang xử lý...'
                  : 'Enhancing...'
                : lang === 'vi'
                  ? 'Tải lên từ thiết bị'
                  : 'Upload from device'}
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif"
                className="hidden"
                disabled={uploading}
                onChange={e => {
                  handleUpload(e.target.files?.[0] ?? null)
                  e.target.value = ''
                }}
              />
            </label>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-sand text-lg text-ink/70 hover:border-teal"
              aria-label={lang === 'vi' ? 'Đóng' : 'Close'}
            >
              ×
            </button>
          </div>
        </div>

        {error && (
          <p className="mt-3 rounded-xl bg-red-50 px-3.5 py-2 text-sm text-red-800">{error}</p>
        )}

        {items.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-bold text-ink">
              {lang === 'vi' ? 'Ảnh đã tải lên' : 'Uploaded media'}
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map(asset => (
                <button
                  key={asset.id}
                  type="button"
                  onClick={() => {
                    onSelect(asset.url)
                    onClose()
                  }}
                  className="group overflow-hidden rounded-xl border border-sand bg-ivory text-left transition hover:border-teal hover:shadow-md"
                >
                  <img
                    src={asset.url}
                    alt={asset.altVi || asset.altEn || asset.key}
                    className="aspect-[4/3] w-full object-cover transition group-hover:scale-105"
                  />
                  <span className="block truncate px-2 py-1.5 text-xs font-medium text-ink">
                    {asset.altVi || asset.altEn || asset.key}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="mt-5">
          <p className="mb-2 text-sm font-bold text-ink">
            {lang === 'vi' ? 'Ảnh có sẵn trong thư viện website' : 'Website built-in library'}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {BUILTIN_IMAGES.map(img => (
              <button
                key={img.url}
                type="button"
                onClick={() => {
                  onSelect(img.url)
                  onClose()
                }}
                className="group overflow-hidden rounded-xl border border-sand bg-ivory text-left transition hover:border-teal hover:shadow-md"
              >
                <img
                  src={img.url}
                  alt={lang === 'vi' ? img.labelVi : img.labelEn}
                  className="aspect-[4/3] w-full object-cover transition group-hover:scale-105"
                />
                <span className="block truncate px-2 py-1.5 text-xs font-medium text-ink">
                  {lang === 'vi' ? img.labelVi : img.labelEn}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
