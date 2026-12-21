import { useEffect } from 'react'
import { useI18n } from '../../lib/i18n'

export interface ConfirmModalProps {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: 'danger' | 'warning'
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmModal({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel,
  variant = 'danger',
  onConfirm,
  onCancel,
}: ConfirmModalProps) {
  const { lang } = useI18n()
  const vi = lang === 'vi'

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onCancel])

  if (!open) return null

  const confirmCls =
    variant === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : 'bg-teal hover:bg-teal-dark text-white'

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-ink/60 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-sand bg-white p-6 shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        <h3 id="confirm-modal-title" className="font-serif text-xl font-bold text-ink">
          {title}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-ink/80">{message}</p>
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-sand bg-white px-5 py-2 text-sm font-semibold text-ink transition hover:border-teal"
          >
            {cancelLabel || (vi ? 'Quay lại' : 'Cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`rounded-full px-5 py-2 text-sm font-bold shadow-sm transition ${confirmCls}`}
          >
            {confirmLabel || (variant === 'danger' ? (vi ? 'Xóa' : 'Delete') : (vi ? 'Xác nhận' : 'Confirm'))}
          </button>
        </div>
      </div>
    </div>
  )
}
