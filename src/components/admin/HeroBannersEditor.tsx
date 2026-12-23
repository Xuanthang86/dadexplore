import { useEffect, useRef, useState } from 'react'
import {
  DEFAULT_HERO_SLIDES,
  HeroSlide,
  isSafeBannerUrl,
  MAX_HERO_SLIDES,
  parseHeroSlides,
  serializeHeroSlides,
} from '../../lib/heroSlides'
import { MediaPickerModal } from './MediaPickerModal'

interface HeroBannersEditorProps {
  value?: string
  vi: boolean
  canEdit: boolean
  fieldCls: string
  onChange: (nextJson: string) => void
  onSave: (nextJson: string) => Promise<void>
}

export function HeroBannersEditor({
  value,
  vi,
  canEdit,
  fieldCls,
  onChange,
  onSave,
}: HeroBannersEditorProps) {
  const [slides, setSlides] = useState<HeroSlide[]>(() => parseHeroSlides(value))
  const [pickerTarget, setPickerTarget] = useState<'new' | number | null>(null)
  const [saving, setSaving] = useState(false)
  const [validationMsg, setValidationMsg] = useState('')
  const lastEmittedRef = useRef<string | undefined>(value)

  useEffect(() => {
    if (value === lastEmittedRef.current) return
    lastEmittedRef.current = value
    setSlides(parseHeroSlides(value))
  }, [value])

  const emitChange = (json: string) => {
    lastEmittedRef.current = json
    onChange(json)
  }

  const commit = (next: HeroSlide[]) => {
    setSlides(next)
    setValidationMsg('')
    emitChange(serializeHeroSlides(next))
  }

  const updateSlide = (idx: number, patch: Partial<HeroSlide>) => {
    commit(slides.map((s, i) => (i === idx ? { ...s, ...patch } : s)))
  }

  const moveSlide = (idx: number, delta: -1 | 1) => {
    const target = idx + delta
    if (target < 0 || target >= slides.length) return
    const next = [...slides]
    const [moved] = next.splice(idx, 1)
    next.splice(target, 0, moved)
    commit(next)
  }

  const removeSlide = (idx: number) => {
    if (slides.length <= 1) return
    commit(slides.filter((_, i) => i !== idx))
  }

  const addBlankSlide = () => {
    if (slides.length >= MAX_HERO_SLIDES) return
    const next = [...slides, { src: '', altVi: '', altEn: '' }]
    setSlides(next)
    setValidationMsg('')
  }

  const handleReset = async () => {
    const next = DEFAULT_HERO_SLIDES.map(s => ({ ...s }))
    setSlides(next)
    setValidationMsg('')
    emitChange('')
    if (canEdit) {
      setSaving(true)
      await onSave('')
      setSaving(false)
    }
  }

  const handleSave = async () => {
    const invalidIdx = slides.findIndex(s => !isSafeBannerUrl(s.src))
    if (invalidIdx !== -1) {
      setValidationMsg(
        vi
          ? `Banner #${invalidIdx + 1} chưa có đường dẫn ảnh hợp lệ (https:// hoặc /images/...).`
          : `Slide #${invalidIdx + 1} needs a valid image URL (https:// or /images/...).`
      )
      return
    }
    if (slides.length === 0) {
      setValidationMsg(vi ? 'Cần ít nhất 1 banner trang chủ.' : 'At least 1 hero banner is required.')
      return
    }
    setValidationMsg('')
    const json = serializeHeroSlides(slides)
    emitChange(json)
    setSaving(true)
    await onSave(json)
    setSaving(false)
  }

  return (
    <div className="rounded-xl border border-sand bg-ivory/70 p-4 sm:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-ink">
            {vi ? 'Ảnh banner trang chủ (Hero slideshow)' : 'Homepage hero banners (Slideshow)'}
          </p>
          <p className="mt-0.5 text-xs text-ink/70">
            {vi
              ? `Quản lý tối đa ${MAX_HERO_SLIDES} ảnh banner tự động chuyển ở đầu trang chủ. Nên dùng ảnh ngang tỷ lệ rộng (16:9 hoặc 16:7), rõ nét.`
              : `Manage up to ${MAX_HERO_SLIDES} rotating homepage hero slides. Landscape images (16:9 or 16:7) work best.`}
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={slides.length >= MAX_HERO_SLIDES}
              onClick={() => setPickerTarget('new')}
              className="rounded-full bg-teal px-3.5 py-1.5 text-xs font-bold text-white transition hover:bg-teal-dark disabled:opacity-50"
            >
              {vi ? '+ Chọn / Tải banner mới' : '+ Pick / Upload banner'}
            </button>
            <button
              type="button"
              disabled={slides.length >= MAX_HERO_SLIDES}
              onClick={addBlankSlide}
              className="rounded-full border border-teal/40 bg-white px-3.5 py-1.5 text-xs font-semibold text-teal-dark transition hover:border-teal disabled:opacity-50"
            >
              {vi ? '+ Dán URL ảnh' : '+ Add URL slide'}
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleReset}
              className="rounded-full border border-sand bg-white px-3.5 py-1.5 text-xs font-semibold text-ink/80 transition hover:border-teal disabled:opacity-50"
            >
              {vi ? 'Khôi phục mặc định' : 'Reset defaults'}
            </button>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-3">
        {slides.map((slide, idx) => {
          const validSrc = isSafeBannerUrl(slide.src)
          return (
            <div
              key={`slide-${idx}`}
              className="flex flex-col gap-3 rounded-xl border border-sand bg-white p-3 shadow-sm md:flex-row md:items-start"
            >
              <div className="relative aspect-[16/7] w-full shrink-0 overflow-hidden rounded-lg border border-sand bg-ink md:w-48">
                {validSrc ? (
                  <img
                    src={slide.src}
                    alt={(vi ? slide.altVi : slide.altEn) || `Banner ${idx + 1}`}
                    className="h-full w-full object-cover object-center opacity-85"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center px-3 text-center text-xs text-ivory/70">
                    {vi ? 'Chưa có ảnh' : 'No image'}
                  </div>
                )}
                <span className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ink/55 via-ink/20 to-transparent" />
                <span className="absolute left-2 top-2 rounded-md bg-ink/85 px-2 py-0.5 text-[11px] font-bold text-amber">
                  #{idx + 1}
                </span>
              </div>

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap gap-2">
                  <input
                    className={`${fieldCls} mt-0 min-w-[200px] flex-1 text-xs`}
                    disabled={!canEdit}
                    placeholder={vi ? 'Đường dẫn ảnh (https://... hoặc /images/...)' : 'Image URL (https://... or /images/...)'}
                    value={slide.src}
                    onChange={e => updateSlide(idx, { src: e.target.value })}
                  />
                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => setPickerTarget(idx)}
                      className="rounded-lg border border-teal/40 bg-teal/5 px-3 py-2 text-xs font-bold text-teal-dark transition hover:bg-teal hover:text-white"
                    >
                      {vi ? 'Đổi ảnh' : 'Change'}
                    </button>
                  )}
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <input
                    className={`${fieldCls} mt-0 text-xs`}
                    disabled={!canEdit}
                    placeholder={vi ? 'Mô tả ảnh (Tiếng Việt - SEO/alt)' : 'Vietnamese alt text'}
                    value={slide.altVi}
                    onChange={e => updateSlide(idx, { altVi: e.target.value })}
                  />
                  <input
                    className={`${fieldCls} mt-0 text-xs`}
                    disabled={!canEdit}
                    placeholder={vi ? 'Mô tả ảnh (Tiếng Anh - SEO/alt)' : 'English alt text'}
                    value={slide.altEn}
                    onChange={e => updateSlide(idx, { altEn: e.target.value })}
                  />
                </div>
              </div>

              {canEdit && (
                <div className="flex shrink-0 items-center gap-1.5 md:flex-col">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveSlide(idx, -1)}
                    aria-label={vi ? 'Đưa lên' : 'Move up'}
                    title={vi ? 'Đưa lên' : 'Move up'}
                    className="rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs font-bold text-ink/80 transition hover:border-teal disabled:opacity-40"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === slides.length - 1}
                    onClick={() => moveSlide(idx, 1)}
                    aria-label={vi ? 'Đưa xuống' : 'Move down'}
                    title={vi ? 'Đưa xuống' : 'Move down'}
                    className="rounded-lg border border-sand bg-ivory px-2.5 py-1.5 text-xs font-bold text-ink/80 transition hover:border-teal disabled:opacity-40"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    disabled={slides.length <= 1}
                    onClick={() => removeSlide(idx)}
                    aria-label={vi ? 'Xóa banner' : 'Remove slide'}
                    title={vi ? 'Xóa banner' : 'Remove slide'}
                    className="rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-40"
                  >
                    {vi ? 'Xóa' : 'Del'}
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {validationMsg && (
        <p role="alert" className="mt-3 text-xs font-semibold text-red-700">
          {validationMsg}
        </p>
      )}

      {canEdit && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-sand/80 pt-3">
          <span className="text-xs text-ink/65">
            {vi
              ? `Đang có ${slides.length}/${MAX_HERO_SLIDES} banner. Bấm "Lưu banner" để cập nhật ngay lên trang chủ.`
              : `${slides.length}/${MAX_HERO_SLIDES} slides configured. Click "Save banners" to apply immediately.`}
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={handleSave}
            className="rounded-full bg-teal px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-teal-dark disabled:opacity-60"
          >
            {saving ? (vi ? 'Đang lưu...' : 'Saving...') : vi ? 'Lưu banner' : 'Save banners'}
          </button>
        </div>
      )}

      {pickerTarget !== null && (
        <MediaPickerModal
          onSelect={url => {
            if (pickerTarget === 'new') {
              if (slides.length < MAX_HERO_SLIDES) {
                commit([...slides, { src: url, altVi: '', altEn: '' }])
              }
            } else {
              updateSlide(pickerTarget, { src: url })
            }
            setPickerTarget(null)
          }}
          onClose={() => setPickerTarget(null)}
        />
      )}
    </div>
  )
}
