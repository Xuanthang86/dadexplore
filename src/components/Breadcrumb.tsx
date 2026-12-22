export interface BreadcrumbItem {
  label: string
  onClick?: () => void
}

interface BreadcrumbProps {
  items: BreadcrumbItem[]
  className?: string
}

export function Breadcrumb({ items, className = 'mb-5' }: BreadcrumbProps) {
  return (
    <nav
      aria-label="Breadcrumb"
      className={`${className} flex max-w-full items-center overflow-hidden`}
    >
      <ol className="inline-flex max-w-full flex-nowrap items-center gap-x-1 rounded-xl border border-teal-dark/15 bg-white/90 px-2.5 py-1.5 text-xs leading-none text-ink/75 shadow-sm sm:gap-x-1.5 sm:px-3.5 sm:py-2 sm:text-sm">
        {items.map((item, idx) => {
          const isFirst = idx === 0
          const isLast = idx === items.length - 1
          return (
            <li
              key={`${item.label}-${idx}`}
              className={`inline-flex items-center gap-1 sm:gap-1.5 ${
                isLast ? 'min-w-0 flex-1 overflow-hidden' : 'shrink-0'
              }`}
            >
              {!isFirst && (
                <svg
                  className="h-3.5 w-3.5 shrink-0 text-ink/35"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M9 18l6-6-6-6" />
                </svg>
              )}
              {item.onClick && !isLast ? (
                <button
                  type="button"
                  onClick={item.onClick}
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-md px-1 py-0.5 font-semibold text-teal-dark transition hover:bg-teal-dark/5 hover:text-teal focus:outline-none focus:ring-2 focus:ring-teal/25 sm:gap-1.5"
                >
                  {isFirst && (
                    <svg
                      className="h-3.5 w-3.5 shrink-0"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M19 12H5" />
                      <path d="M12 19l-7-7 7-7" />
                    </svg>
                  )}
                  <span className="leading-snug">{item.label}</span>
                </button>
              ) : (
                <span
                  title={item.label}
                  className="min-w-0 truncate px-1 py-0.5 font-medium leading-snug text-ink/80"
                  aria-current={isLast ? 'page' : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
