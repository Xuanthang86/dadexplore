interface PromoBarProps {
  text: string
}

export default function PromoBar({ text }: PromoBarProps) {
  const items = text
    .split(/[·•|]|\s+-\s+/)
    .map(s => s.trim())
    .filter(Boolean)
  const baseItems = items.length > 0 ? items : [text.replace(/[·•]/g, ' ').trim()]
  const repeatCount = baseItems.length >= 6 ? 2 : 4
  const repeatedHalf = Array.from({ length: repeatCount }, () => baseItems).flat()

  return (
    <div className="no-print relative w-full max-w-full overflow-hidden border-b border-teal-dark/20 bg-teal-dark py-1.5 text-xs font-medium text-ivory sm:text-[13px]">
      <div className="animate-marquee items-center whitespace-nowrap">
        {[0, 1].map(copyIdx => (
          <div
            key={copyIdx}
            className="flex shrink-0 items-center"
            aria-hidden={copyIdx === 1}
          >
            {repeatedHalf.map((seg, i) => (
              <span key={`${copyIdx}-${i}`} className="inline-flex items-center">
                <span className="px-4 tracking-wide">{seg}</span>
                <span className="h-3 w-px shrink-0 bg-amber/70" aria-hidden="true" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
