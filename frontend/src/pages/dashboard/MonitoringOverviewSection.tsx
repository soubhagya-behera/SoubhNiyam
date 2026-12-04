import { Link } from 'react-router-dom'
import { StatusChip } from '../../components/ui/StatusChip'
import { policyDetailPath } from '../../app/routes'
import { formatDateTime, nextCheckDisplay, statusLabel } from '../../lib/format'
import type { AsyncState } from '../../hooks/useAsyncData'
import type { Policy } from '../../api/types'
import type { DashboardOverviewMap } from './useDashboardOverviews'
import './dashboardStates.css'

/** Real monitoring facts for every tracked policy, one compact row each. */
export function MonitoringOverviewSection({
  policies,
  overviews,
}: {
  policies: AsyncState<Policy[]>
  overviews: DashboardOverviewMap
}) {
  const rows = (policies.data ?? []).flatMap((policy) => {
    const state = overviews.map[policy.id]
    return state?.status === 'ready' && state.overview ? [{ policy, overview: state.overview }] : []
  })

  return (
    <section className="ov-section" aria-label="Policy monitoring overview">
      <div className="ov-section-head">
        <h2 className="type-subheading">Policy monitoring overview</h2>
        <p className="ov-section-note">Recorded state for each tracked document.</p>
      </div>
      {rows.length === 0 ? (
        <p className="ov-empty-note">
          Monitoring details become available once the policy overviews load.
        </p>
      ) : (
        <ul className="ov-rows">
          {rows.map(({ policy, overview }) => (
            <li className="ov-row" key={policy.id}>
              <div className="ov-row-main">
                <Link className="ov-row-title" to={policyDetailPath(policy.id)}>
                  {policy.name}
                </Link>
                <span className="ov-row-meta">
                  {overview.latestVersion
                    ? `Baseline v${overview.latestVersion.versionNumber} · `
                    : 'No baseline · '}
                  {overview.latestCheck
                    ? `last check ${formatDateTime(overview.latestCheck.startedAt)}`
                    : 'no check recorded'}
                </span>
                <span className="ov-row-meta">
                  {overview.nextCheckAt
                    ? nextCheckDisplay(overview.nextCheckAt, overview.status)
                    : statusLabel(overview.status)}
                </span>
              </div>
              <div className="ov-row-side">
                <StatusChip
                  label={statusLabel(overview.status)}
                  tone={overview.status === 'ACTIVE' ? 'positive' : 'neutral'}
                  className="ov-chip"
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
