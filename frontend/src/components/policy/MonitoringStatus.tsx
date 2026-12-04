import { StatusChip } from '../ui/StatusChip'
import {
  monitoringState,
  type MonitoringView,
} from '../../lib/monitoring'
import { formatRelativeTime } from '../../lib/format'
import type { PolicyOverview } from '../../api/types'
import type { PolicyOverviewState } from '../../hooks/usePolicyOverview'
import { cn } from '../../lib/cn'

/**
 * Shared monitoring-status presentation for one policy.
 *
 * Renders the monitoring truth (badge + plain sentence) from a
 * `PolicyOverviewState` — the same view used by the Overview page, the
 * My Policies list, and the policy detail page, so the wording is
 * defined exactly once in `lib/monitoring.ts`.
 *
 * States that have no data yet are honest: loading renders a quiet
 * placeholder, an error says the status is unavailable (never a fake
 * status), and a policy with no overview at all renders nothing.
 */
export interface MonitoringStatusProps {
  state: PolicyOverviewState | undefined
  className?: string
  /** Renders the sentence under the badge instead of beside it. */
  stacked?: boolean
}

export function MonitoringStatus({
  state,
  className,
  stacked = false,
}: MonitoringStatusProps) {
  if (!state) return null

  if (state.status === 'loading') {
    return (
      <div
        role="status"
        aria-label="Checking monitoring status"
        className={cn('flex items-center gap-3 py-1', className)}
      >
        <span className="pol-monitor-placeholder h-5 w-24 animate-pulse" aria-hidden="true" />
        <span className="pol-monitor-placeholder h-3 w-48 animate-pulse" aria-hidden="true" />
      </div>
    )
  }

  if (state.status === 'error') {
    return (
      <p
        className={cn('font-body text-sm text-ink-ghost', className)}
        role="note"
      >
        Monitoring status unavailable right now.
      </p>
    )
  }

  const overview = state.overview
  if (!overview) return null

  const view = monitoringState(overview)
  if (!view) return null

  return (
    <div
      className={cn(
        stacked ? 'flex flex-col gap-2' : 'flex flex-wrap items-center gap-3',
        className,
      )}
    >
      <StatusChip
        label={view.chipLabel}
        tone={view.chipTone}
        className={
          cn(
            'pol-chip',
            view.chipDanger ? 'text-negative border-negative/40' : undefined,
          )
        }
      />
      <span className="pol-monitor-line">
        {monitoringSentence(view, overview)}
      </span>
    </div>
  )
}

/**
 * Extends the monitoring sentence with the recorded next-check fact.
 * The wording stays careful: it reports what the engine has on record
 * and never claims a scheduler will honour it.
 */
export function monitoringSentence(
  view: MonitoringView,
  overview: PolicyOverview,
): string {
  const sentence = view.line
  if (overview.status !== 'ACTIVE' || !overview.nextCheckAt) return sentence
  const due = new Date(overview.nextCheckAt)
  if (Number.isNaN(due.getTime())) return sentence
  const dueWord = due.getTime() <= Date.now() ? 'due since' : 'due at'
  const when = formatRelativeTime(overview.nextCheckAt)
  return `${sentence} Next check recorded as ${dueWord} ${when}.`
}
