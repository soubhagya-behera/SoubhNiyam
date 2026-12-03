import { cn } from '../../lib/cn'

/** One bar per sensitivity step 1-5; heights rise from left to right. */
const BAR_HEIGHT = ['h-3', 'h-4', 'h-5', 'h-6', 'h-7'] as const

/**
 * Read-only visualisation of a 0-5 sensitivity value.
 *
 * Recovered from the original bar-chart indicator: the bars share a bottom
 * baseline and gain height with each step, so the level reads like a cellular
 * signal meter rather than five equal capsules. Filled bars use the page's
 * electric green with a restrained glow; the rest stay muted. The numeric
 * value and aria-label keep the level available without relying on colour.
 */
export function SensitivityScale({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(5, Math.round(value)))
  const descriptor =
    clamped === 0
      ? 'Not sensitive'
      : clamped <= 2
        ? 'Low sensitivity'
        : clamped <= 4
          ? 'Medium sensitivity'
          : 'High sensitivity'

  return (
    <div className="flex shrink-0 items-center justify-end gap-4 sm:gap-7">
      <span
        className="flex items-end gap-1"
        role="img"
        aria-label={`Sensitivity ${clamped} of 5: ${descriptor}`}
      >
        {BAR_HEIGHT.map((height, index) => (
          <span
            key={index}
            aria-hidden="true"
            className={cn(
              'sensitivity-step block w-1.5 rounded-[2px]',
              height,
              index < clamped
                ? 'sensitivity-step-active'
                : 'sensitivity-step-empty',
            )}
          />
        ))}
      </span>
      <span className="font-body text-sm tabular-nums text-ink-secondary">
        {clamped}/5
      </span>
    </div>
  )
}