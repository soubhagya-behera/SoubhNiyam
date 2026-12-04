import { getImpactSummary } from '../../api/impact'
import { listPolicies } from '../../api/policies'
import { PageContainer } from '../../components/layout/PageContainer'
import { SkeletonRows } from '../../components/ui/AsyncState'
import { useAsyncData } from '../../hooks/useAsyncData'
import { maxImpactScoreDisplay } from '../../lib/format'
import type { ImpactSummary, Policy } from '../../api/types'
import { HeroSection } from './HeroSection'
import { ImpactOverview } from './ImpactOverview'
import { LatestImpactSection } from './LatestImpactSection'
import { NeedsAttentionSection } from './NeedsAttentionSection'
import {
  NotificationsPanel,
  RecommendationsPanel,
} from './DashboardPanels'
import { OnboardingChecklist } from './OnboardingChecklist'
import { PoliciesSection } from './PoliciesSection'
import './dashboard.css'

/**
 * Overview command centre. All figures come from the impact summary and the
 * policy feed; attention flags come from each policy's recorded overview.
 * Nothing is fabricated, and a confirmed empty account sees compact onboarding
 * instead of a wall of zero figures.
 */
export function DashboardPage() {
  const policies = useAsyncData<Policy[]>(
    (signal) => listPolicies({ page: 0, size: 50 }, signal),
    (data) => data.length === 0,
  )
  const summary = useAsyncData<ImpactSummary>((signal) => getImpactSummary(signal))

  const all = policies.data ?? []
  const hasPolicies = all.length > 0
  const directory: Record<string, Policy> = Object.fromEntries(
    all.map((policy) => [policy.id, policy]),
  )

  return (
    <div className="overview-page">
      <PageContainer size="wide">
        <HeroSection />

        {policies.isInitialLoading ? (
          <div className="ov-section">
            <SkeletonRows rows={3} />
          </div>
        ) : null}

        {hasPolicies ? (
          <>
            <dl className="ov-metrics" aria-label="Intelligence summary">
              <div className="ov-metric">
                <dt>Policies tracked</dt>
                <dd className="tabular-nums">{all.length}</dd>
              </div>
              <div className="ov-metric">
                <dt>Impact assessments</dt>
                <dd className="tabular-nums">
                  {summary.isInitialLoading ? '—' : summary.data?.totalAssessments ?? 0}
                </dd>
              </div>
              <div className="ov-metric ov-metric-accent">
                <dt>Actions recommended</dt>
                <dd className="tabular-nums">
                  {summary.isInitialLoading ? '—' : summary.data?.actionableRecommendations ?? 0}
                </dd>
              </div>
              <div className="ov-metric">
                <dt>Highest impact score</dt>
                <dd className="tabular-nums">
                  {summary.isInitialLoading ? '—' : maxImpactScoreDisplay(summary.data)}
                </dd>
              </div>
            </dl>

            <NeedsAttentionSection policies={policies} />

            <p className="type-label ov-eyebrow ov-activity-label">
              Recent activity
            </p>
            <div className="ov-two-col">
              <div>
                <LatestImpactSection state={summary} />
                <PoliciesSection state={policies} />
              </div>
              <div>
                <NotificationsPanel directory={directory} />
                <RecommendationsPanel directory={directory} />
              </div>
            </div>

            <ImpactOverview policies={policies} summary={summary} />
          </>
        ) : null}

        {policies.status === 'success' && !hasPolicies ? (
          <OnboardingChecklist />
        ) : null}
      </PageContainer>
    </div>
  )
}
