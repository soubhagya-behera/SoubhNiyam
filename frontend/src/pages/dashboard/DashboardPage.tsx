import { getImpactSummary } from '../../api/impact'
import { listNotifications } from '../../api/notifications'
import { listPolicies } from '../../api/policies'
import { PageContainer } from '../../components/layout/PageContainer'
import { SkeletonRows } from '../../components/ui/AsyncState'
import { useAsyncData } from '../../hooks/useAsyncData'
import type { ImpactSummary, Notification, Policy } from '../../api/types'
import { HeroSection } from './HeroSection'
import { ImpactOverview } from './ImpactOverview'
import { LatestImpactSection } from './LatestImpactSection'
import { NeedsAttentionSection } from './NeedsAttentionSection'
import {
  NotificationsPanel,
  RecommendationsPanel,
} from './DashboardPanels'
import { EmptyWorkspaceActivity } from './EmptyWorkspaceActivity'
import { MonitoringOverviewSection } from './MonitoringOverviewSection'
import { OnboardingChecklist } from './OnboardingChecklist'
import { PoliciesSection } from './PoliciesSection'
import { useDashboardOverviews } from './useDashboardOverviews'
import './dashboard.css'
import './dashboardStates.css'

/**
 * Overview command centre. Every figure comes from a real endpoint: the
 * policy feed, the impact summary, the notification feed and per-policy
 * overviews. The two account states share one composition; only the content
 * changes when there is nothing recorded yet.
 */
export function DashboardPage() {
  const policies = useAsyncData<Policy[]>(
    (signal) => listPolicies({ page: 0, size: 50 }, signal),
    (data) => data.length === 0,
  )
  const summary = useAsyncData<ImpactSummary>((signal) => getImpactSummary(signal))
  const notifications = useAsyncData<Notification[]>(
    (signal) => listNotifications({ page: 0, size: 100 }, signal),
    (data) => data.length === 0,
  )

  const all = policies.data ?? []
  const hasPolicies = all.length > 0
  const overviews = useDashboardOverviews(all.map((policy) => policy.id))
  const directory: Record<string, Policy> = Object.fromEntries(
    all.map((policy) => [policy.id, policy]),
  )
  const figure = (value: number | string | undefined) =>
    value === undefined ? '—' : value

  return (
    <div className="overview-page">
      <PageContainer size="wide">
        <HeroSection />

        <dl className="ov-metrics" aria-label="Workspace snapshot">
          <div className="ov-metric">
            <dt>Tracked policies</dt>
            <dd className="tabular-nums">
              {figure(policies.isInitialLoading ? undefined : all.length)}
            </dd>
          </div>
          <div className="ov-metric">
            <dt>Detected changes</dt>
            <dd className="tabular-nums">
              {figure(
                notifications.isInitialLoading
                  ? undefined
                  : notifications.data?.length ?? 0,
              )}
            </dd>
          </div>
          <div className="ov-metric">
            <dt>Impact assessments</dt>
            <dd className="tabular-nums">
              {figure(
                summary.isInitialLoading ? undefined : summary.data?.totalAssessments ?? 0,
              )}
            </dd>
          </div>
          <div className="ov-metric ov-metric-accent">
            <dt>Open recommendations</dt>
            <dd className="tabular-nums">
              {figure(
                summary.isInitialLoading
                  ? undefined
                  : summary.data?.actionableRecommendations ?? 0,
              )}
            </dd>
          </div>
        </dl>

        {policies.isInitialLoading ? (
          <div className="ov-section">
            <SkeletonRows rows={3} />
          </div>
        ) : null}

        {hasPolicies ? (
          <>
            <NeedsAttentionSection policies={policies} overviews={overviews} />

            <NotificationsPanel
              directory={directory}
              notificationsState={notifications}
            />

            <div className="ov-impact-group">
              <LatestImpactSection state={summary} />
              <ImpactOverview policies={policies} summary={summary} />
            </div>

            <RecommendationsPanel directory={directory} />

            <p className="type-label ov-eyebrow ov-activity-label">
              Recent activity
            </p>
            <PoliciesSection state={policies} />

            <MonitoringOverviewSection policies={policies} overviews={overviews} />
          </>
        ) : null}

        {policies.status === 'success' && !hasPolicies ? (
          <>
            <OnboardingChecklist />
            <EmptyWorkspaceActivity />
          </>
        ) : null}
      </PageContainer>
    </div>
  )
}
