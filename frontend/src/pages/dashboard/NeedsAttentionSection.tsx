import { Link } from 'react-router-dom'
import { CircleAlert, ShieldCheck } from 'lucide-react'
import { SkeletonRows } from '../../components/ui/AsyncState'
import { StatusChip } from '../../components/ui/StatusChip'
import { policyDetailPath } from '../../app/routes'
import type { AsyncState } from '../../hooks/useAsyncData'
import type { Policy } from '../../api/types'
import { attentionReason, useDashboardOverviews } from './useDashboardOverviews'
import './dashboard.css'

/**
 * The attention-first section. Every flag comes from a recorded overview: a
 * missing baseline or a failed check. Loading and error entries are never
 * reported as a problem, so the section cannot cry wolf.
 */
export function NeedsAttentionSection({
  policies,
}: {
  policies: AsyncState<Policy[]>
}) {
  const tracked = policies.data ?? []
  const overviews = useDashboardOverviews(tracked.map((policy) => policy.id))
  const attention = tracked.flatMap((policy) => {
    const state = overviews.map[policy.id]
    if (!state || state.status !== 'ready') return []
    const reason = attentionReason(state.overview)
    return reason ? [{ policy, reason }] : []
  })

  return (
    <section className="ov-section" aria-label="Needs attention">
      <div className="ov-section-head">
        <h2 className="type-subheading">Needs attention</h2>
        <p className="ov-section-note">
          Policies where a check failed or a baseline is still missing.
        </p>
      </div>

      {overviews.isLoading ? <SkeletonRows rows={1} /> : null}

      {!overviews.isLoading && attention.length === 0 ? (
        <p className="ov-empty-note">
          <ShieldCheck size={16} strokeWidth={1.8} aria-hidden="true" /> Nothing
          needs your attention. Every tracked policy has a recorded baseline
          and a successful last check.
        </p>
      ) : null}

      {attention.length > 0 ? (
        <ul className="ov-rows">
          {attention.map(({ policy, reason }) => (
            <li className="ov-row" key={policy.id}>
              <div className="ov-row-main">
                <Link className="ov-row-title" to={policyDetailPath(policy.id)}>
                  {policy.name}
                </Link>
                <span className="ov-row-meta">{reason}</span>
              </div>
              <div className="ov-row-side">
                <StatusChip
                  label="Review"
                  tone="neutral"
                  className="ov-chip text-negative border-negative/40"
                />
                <CircleAlert size={16} strokeWidth={1.8} aria-hidden="true" />
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
