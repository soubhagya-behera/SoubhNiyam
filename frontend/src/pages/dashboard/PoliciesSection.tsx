import { Link } from 'react-router-dom'
import { Button, LinkButton } from '../../components/ui/Button'
import {
  EmptyState,
  ErrorState,
  SkeletonRows,
} from '../../components/ui/AsyncState'
import { StatusChip } from '../../components/ui/StatusChip'
import { policyDetailPath, ROUTES } from '../../app/routes'
import { displayUrl, formatRelativeTime, statusLabel } from '../../lib/format'
import type { AsyncState } from '../../hooks/useAsyncData'
import type { Policy } from '../../api/types'
import './dashboard.css'

/** Short preview of tracked policies, linking through to the full directory. */
export function PoliciesSection({ state }: { state: AsyncState<Policy[]> }) {
  const preview = (state.data ?? []).slice(0, 5)

  return (
    <section className="ov-section" aria-label="Your policies">
      <div className="ov-section-head">
        <h2 className="type-subheading">Your policies</h2>
        <Button
          variant="secondary"
          className="ov-btn ov-outline"
          onClick={state.reload}
          disabled={state.status === 'loading'}
        >
          Refresh
        </Button>
      </div>
      {state.isInitialLoading ? <SkeletonRows rows={3} /> : null}
      {state.status === 'error' && state.errorMessage ? (
        <ErrorState message={state.errorMessage} onRetry={state.reload} />
      ) : null}
      {state.isEmpty ? (
        <EmptyState
          title="No policies yet"
          description="Add the URL of a policy document you want to track and the engine will watch it for changes."
          action={<LinkButton to={ROUTES.policies}>Add a policy</LinkButton>}
        />
      ) : null}
      {preview.length > 0 ? (
        <ul className="ov-rows">
          {preview.map((policy) => (
            <li className="ov-row" key={policy.id}>
              <Link className="ov-row-main" to={policyDetailPath(policy.id)}>
                <span className="ov-row-title">{policy.name}</span>
                <span className="ov-row-meta">{displayUrl(policy.url)}</span>
              </Link>
              <div className="ov-row-side">
                <span className="ov-section-note">
                  {formatRelativeTime(policy.updatedAt)}
                </span>
                <StatusChip
                  label={statusLabel(policy.status)}
                  tone={policy.status === 'ACTIVE' ? 'positive' : 'neutral'}
                  className="ov-chip"
                />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
