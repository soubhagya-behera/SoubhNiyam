import { Link } from 'react-router-dom'
import { ErrorState, SkeletonRows } from '../../components/ui/AsyncState'
import { ROUTES } from '../../app/routes'
import {
  bandColor,
  bandDescription,
  bandLabel,
  formatRelativeTime,
} from '../../lib/format'
import type { AsyncState } from '../../hooks/useAsyncData'
import type { ImpactSummary } from '../../api/types'
import './dashboard.css'

/** Latest recorded assessment, with a link through to the full history. */
export function LatestImpactSection({
  state,
}: {
  state: AsyncState<ImpactSummary>
}) {
  const latest = state.data?.latest ?? null

  return (
    <section className="ov-section" aria-label="Latest impact">
      <div className="ov-section-head">
        <h2 className="type-subheading">Latest impact</h2>
        <Link className="ov-link" to={ROUTES.assessments}>
          View assessments
        </Link>
      </div>
      {state.isInitialLoading ? <SkeletonRows rows={1} /> : null}
      {state.status === 'error' && state.errorMessage ? (
        <ErrorState message={state.errorMessage} onRetry={state.reload} />
      ) : null}
      {latest ? (
        <ul className="ov-rows">
          <li className="ov-row">
            <div className="ov-row-main">
              <span className={`ov-row-title ${bandColor(latest.aggregateBand)}`}>
                {bandLabel(latest.aggregateBand)} impact
              </span>
              <span className="ov-row-meta">
                {bandDescription(latest.aggregateBand)}
              </span>
              <span className="ov-row-meta">
                v{latest.previousVersionNumber} → v{latest.versionNumber} ·{' '}
                {formatRelativeTime(latest.createdAt)}
              </span>
            </div>
            <div className="ov-row-side">
              <span className="ov-score">
                <strong className="tabular-nums">{latest.aggregateScore}</strong>
                <span>/ 100</span>
              </span>
            </div>
          </li>
        </ul>
      ) : null}
      {state.status === 'success' && !latest ? (
        <p className="ov-empty-note">
          No assessments yet. Once a tracked policy changes, its recorded impact
          appears here.
        </p>
      ) : null}
    </section>
  )
}
