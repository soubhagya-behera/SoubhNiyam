import { Link } from 'react-router-dom'
import { MonitoringStatus } from '../../components/policy/MonitoringStatus'
import { StatusChip } from '../../components/ui/StatusChip'
import { displayUrl, formatDateTime, statusLabel } from '../../lib/format'
import { policyDetailPath } from '../../app/routes'
import type { Policy } from '../../api/types'
import type { PolicyOverviewState } from '../../hooks/usePolicyOverview'
import './policyDirectory.css'

/**
 * Desktop directory table. A real `<table>` keeps the column relationships
 * structural; full URLs stay in `title` while CSS truncates the display text.
 * Monitoring facts come from the overview map fetched once by the page.
 */
export function PolicyTable({
  policies,
  overviewMap,
}: {
  policies: Policy[]
  overviewMap: Record<string, PolicyOverviewState>
}) {
  return (
    <table className="pol-table">
      <caption className="sr-only">
        Tracked policy documents with status, monitoring state and last update
        time
      </caption>
      <thead>
        <tr>
          <th scope="col">Policy</th>
          <th scope="col">Status</th>
          <th scope="col">Monitoring</th>
          <th scope="col">Updated</th>
        </tr>
      </thead>
      <tbody>
        {policies.map((policy) => (
          <tr key={policy.id}>
            <td>
              <Link
                to={policyDetailPath(policy.id)}
                className="pol-table-name"
              >
                {policy.name}
              </Link>
              <span className="pol-table-url" title={policy.url}>
                {displayUrl(policy.url)}
              </span>
            </td>
            <td>
              <StatusChip
                label={statusLabel(policy.status)}
                tone={policy.status === 'ACTIVE' ? 'positive' : 'neutral'}
                className="pol-chip"
              />
            </td>
            <td>
              <MonitoringStatus
                state={overviewMap[policy.id]}
                stacked
                className="pol-monitor"
              />
            </td>
            <td>
              <time className="pol-table-date" dateTime={policy.updatedAt}>
                {formatDateTime(policy.updatedAt)}
              </time>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
