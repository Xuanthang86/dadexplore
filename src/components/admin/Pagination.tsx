import { useEffect, useMemo, useState } from 'react'
import { useI18n } from '../../lib/i18n'

export function usePagination<T>(items: T[], pageSize = 8) {
  const [page, setPage] = useState(1)
  const totalPages = Math.max(1, Math.ceil(items.length / pageSize))

  useEffect(() => {
    if (page > totalPages) setPage(totalPages)
  }, [page, totalPages])

  const pageItems = useMemo(() => {
    const start = (page - 1) * pageSize
    return items.slice(start, start + pageSize)
  }, [items, page, pageSize])

  return {
    page,
    setPage,
    totalPages,
    total: items.length,
    pageSize,
    pageItems,
  }
}

export function Pagination({
  page,
  totalPages,
  total,
  pageSize,
  onChange,
}: {
  page: number
  totalPages: number
  total: number
  pageSize: number
  onChange: (next: number) => void
}) {
  const { lang } = useI18n()
  if (totalPages <= 1) return null

  const start = (page - 1) * pageSize + 1
  const end = Math.min(total, page * pageSize)

  // Show compact page window
  const pages: number[] = []
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= page - 1 && i <= page + 1)) {
      pages.push(i)
    }
  }

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-2.5 rounded-2xl border border-sand bg-white px-3.5 py-3 text-xs sm:flex-row sm:px-4 sm:text-sm">
      <p className="text-center text-ink/75 sm:text-left">
        {lang === 'vi'
          ? `Hiển thị ${start} - ${end} / ${total} mục`
          : `Showing ${start} - ${end} of ${total}`}
      </p>
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
          className="whitespace-nowrap rounded-lg border border-sand bg-ivory px-2.5 py-1 font-semibold text-ink transition hover:border-teal hover:text-teal-dark disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:py-1.5"
        >
          {lang === 'vi' ? '← Trước' : '← Prev'}
        </button>
        {pages.map((p, idx) => {
          const prev = pages[idx - 1]
          const showGap = prev && p - prev > 1
          return (
            <span key={p} className="inline-flex items-center gap-1.5">
              {showGap && <span className="px-1 text-ink/45">...</span>}
              <button
                type="button"
                onClick={() => onChange(p)}
                aria-current={p === page ? 'page' : undefined}
                className={`min-w-[2rem] rounded-lg px-2 py-1 font-bold transition sm:min-w-[2.25rem] sm:px-2.5 sm:py-1.5 ${
                  p === page
                    ? 'bg-teal text-white shadow-sm'
                    : 'border border-sand bg-white text-ink hover:border-teal hover:text-teal-dark'
                }`}
              >
                {p}
              </button>
            </span>
          )
        })}
        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
          className="whitespace-nowrap rounded-lg border border-sand bg-ivory px-2.5 py-1 font-semibold text-ink transition hover:border-teal hover:text-teal-dark disabled:cursor-not-allowed disabled:opacity-45 sm:px-3 sm:py-1.5"
        >
          {lang === 'vi' ? 'Sau →' : 'Next →'}
        </button>
      </div>
    </div>
  )
}
