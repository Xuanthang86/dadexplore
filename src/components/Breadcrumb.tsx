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
      className={`${className} flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-snug text-ink/70`}
    >
      {items.map((item, idx) => {
        const isFirst = idx === 0
        const isLast = idx === items.length - 1
        return (
          <span
            key={`${item.label}-${idx}`}
            className="inline-flex min-w-0 max-w-full items-center gap-2"
          >
            {!isFirst && (
              <span aria-hidden="true" className="select-none text-ink/30">
                /
              </span>
            )}
            {item.onClick && !isLast ? (
              <button
                type="button"
                onClick={item.onClick}
                className="inline-flex items-center gap-1 whitespace-nowrap font-semibold text-teal-dark underline-offset-4 transition hover:text-teal hover:underline"
              >
                {isFirst && <span aria-hidden="true">←</span>}
                <span>{item.label}</span>
              </button>
            ) : (
              <span
                className="break-words font-medium text-ink/80"
                aria-current={isLast ? 'page' : undefined}
              >
                {item.label}
              </span>
            )}
          </span>
        )
      })}
    </nav>
  )
}
