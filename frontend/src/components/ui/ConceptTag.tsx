import { cn } from '../../lib/cn'

/**
 * A small privacy-concept tag.
 *
 * Renders the backend-owned human label when available and falls back to
 * the raw code rendered in the mono face — recognizable, honest, and
 * visually marked as an identifier rather than disguised as prose.
 *
 * `code === null` renders nothing, so rows that belong to no single
 * concept can omit the tag cleanly.
 */
export interface ConceptTagProps {
  code: string | null
  /** conceptCode -> label map from the concept catalog hook. */
  labels?: Record<string, string> | undefined
  className?: string | undefined
}

export function ConceptTag({ code, labels, className }: ConceptTagProps) {
  if (!code) return null

  const label = labels?.[code] ?? code
  const known = labels ? code in labels : false

  return (
    <span
      className={cn(
        'inline-flex items-center border border-line px-2 py-0.5',
        'font-body text-xs tracking-[0.04em] text-ink-secondary',
        className,
      )}
    >
      {known ? (
        label
      ) : (
        <span className="font-mono text-[11px] text-ink-ghost">{label}</span>
      )}
    </span>
  )
}
