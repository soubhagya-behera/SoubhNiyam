import { Link } from 'react-router-dom'
import { useState } from 'react'
import { BellRing, Lightbulb } from 'lucide-react'
import { toErrorMessage } from '../../api/errors'
import {
  listNotifications,
  listUnreadNotifications,
  markNotificationRead,
} from '../../api/notifications'
import { listRecommendations } from '../../api/recommendations'
import { listImpactAssessments } from '../../api/impact'
import { ErrorState, SkeletonRows } from '../../components/ui/AsyncState'
import { Button } from '../../components/ui/Button'
import { StatusChip } from '../../components/ui/StatusChip'
import { policyDetailPath, recommendationDetailPath, ROUTES } from '../../app/routes'
import { useAsyncData, type AsyncState } from '../../hooks/useAsyncData'
import {
  actionKindLabel,
  bandColor,
  bandLabel,
  formatRelativeTime,
} from '../../lib/format'
import type {
  ImpactAssessmentSummary,
  Notification,
  Policy,
  RecommendationSummary,
} from '../../api/types'
import './dashboard.css'

/** Backend page limit for the unread feed; a full page is a lower bound. */
export const UNREAD_BADGE_PAGE_SIZE = 100
const RECOMMENDATION_LOOKUP_PAGE_SIZE = 100

/**
 * Two compact preview panels, each owning its own request so one slow or
 * failing endpoint degrades only that panel. The shared directory lets both
 * name the affected policy without printing a raw id.
 */

/** Assessment id → policy id, from the assessments feed. */
function toAssessmentPolicyMap(
  assessments: ImpactAssessmentSummary[] | null | undefined,
): Record<string, string> {
  const map: Record<string, string> = {}
  for (const assessment of assessments ?? []) map[assessment.id] = assessment.policyId
  return map
}

function isActionable(item: RecommendationSummary): boolean {
  return item.actionKind !== 'NONE_REQUIRED'
}

/** Neutral display name for a policy the directory cannot resolve. */
function policyNameForId(policy: { name: string } | null | undefined): string {
  return policy ? policy.name : 'Unknown policy'
}

/** Two-argument helper pinned by the dashboard panel tests. */
export function recommendationMetaLine(
  conceptCode: string | null,
  createdAt: string,
): string {
  const age = formatRelativeTime(createdAt)
  return conceptCode ? `${conceptCode} · ${age}` : age
}

function recommendationRowMeta(item: RecommendationSummary): string {
  const age = formatRelativeTime(item.createdAt)
  const action = actionKindLabel(item.actionKind)
  return item.conceptCode
    ? `${action} — ${item.conceptCode} — ${age}`
    : `${action} — ${age}`
}

export function unreadBadgeLabel(count: number): string | null {
  if (count <= 0) return null
  if (count >= UNREAD_BADGE_PAGE_SIZE) return `${UNREAD_BADGE_PAGE_SIZE}+ unread`
  return `${count} unread`
}

export function canMarkNotificationRead(notification: Notification): boolean {
  return !notification.read
}

export function toMarkReadError(error: unknown): string {
  return toErrorMessage(error)
}

export async function markReadAndReload(
  notificationId: string,
  reload: () => void,
): Promise<void> {
  await markNotificationRead(notificationId)
  reload()
}

export function RecommendationRow({
  item,
  directory,
  assessmentPolicyMap,
}: {
  item: RecommendationSummary
  directory: Record<string, Policy>
  assessmentPolicyMap: Record<string, string>
}) {
  const policyId = assessmentPolicyMap[item.assessmentId] ?? null
  const policy = policyId ? (directory[policyId] ?? null) : null
  return (
    <li className="ov-row">
      <Link
        to={recommendationDetailPath(item.id)}
        aria-label={`${actionKindLabel(item.actionKind)} — open details`}
        className="ov-row-main"
      >
        <span className="ov-row-title">{actionKindLabel(item.actionKind)}</span>
        <span className="ov-row-meta">{recommendationRowMeta(item)}</span>
        <span className="ov-row-meta">
          About <span>{policyNameForId(policy)}</span>
        </span>
      </Link>
      <div className="ov-row-side">
        <StatusChip
          label={bandLabel(item.personalizedBand)}
          tone={item.personalizedBand === 'NONE' ? 'neutral' : 'accent'}
          className={bandColor(item.personalizedBand)}
        />
        <Lightbulb size={16} strokeWidth={1.8} aria-hidden="true" />
      </div>
    </li>
  )
}

export function RecommendationsPanel({
  directory,
}: {
  directory: Record<string, Policy>
}) {
  const state = useAsyncData<RecommendationSummary[]>(
    (signal) => listRecommendations({ page: 0, size: 5 }, signal),
    (data) => data.filter(isActionable).length === 0,
  )
  const assessments = useAsyncData(
    (signal) =>
      listImpactAssessments({ page: 0, size: RECOMMENDATION_LOOKUP_PAGE_SIZE }, signal),
    () => false,
  )
  const actionable = (state.data?.filter(isActionable) ?? []).slice(0, 5)
  const policyMap = toAssessmentPolicyMap(assessments.data)

  return (
    <section className="ov-section" aria-label="Recommended actions">
      <div className="ov-section-head">
        <h2 className="type-subheading">Recommended actions</h2>
        <p className="ov-section-note">Personalised to your privacy profile.</p>
      </div>
      {state.isInitialLoading || assessments.isInitialLoading ? (
        <SkeletonRows rows={2} />
      ) : null}
      {state.status === 'error' && state.errorMessage ? (
        <ErrorState message={state.errorMessage} onRetry={state.reload} />
      ) : null}
      {state.isEmpty ? (
        <p className="ov-empty-note">
          Nothing needs your attention right now. Recommendations appear when a
          tracked policy changes in a way that affects you.
        </p>
      ) : null}
      {actionable.length > 0 ? (
        <ul className="ov-rows">
          {actionable.map((item) => (
            <RecommendationRow
              key={item.id}
              item={item}
              directory={directory}
              assessmentPolicyMap={policyMap}
            />
          ))}
        </ul>
      ) : null}
    </section>
  )
}

export function notificationPolicyName(
  directory: Record<string, Policy>,
  notification: Notification,
): string {
  return policyNameForId(directory[notification.policyId])
}

export function NotificationsPanel({
  directory,
  notificationsState,
}: {
  directory: Record<string, Policy>
  notificationsState?: AsyncState<Notification[]>
}) {
  const own = useAsyncData<Notification[]>(
    (signal) => listNotifications({ page: 0, size: 5 }, signal),
    (data) => data.length === 0,
    { enabled: !notificationsState },
  )
  const state = notificationsState ?? own
  const unread = useAsyncData<Notification[]>(
    (signal) =>
      listUnreadNotifications({ page: 0, size: UNREAD_BADGE_PAGE_SIZE }, signal),
    () => false,
  )
  const badge = unreadBadgeLabel(unread.data?.length ?? 0)
  const [pendingIds, setPendingIds] = useState<string[]>([])
  const [markFailure, setMarkFailure] = useState<{
    notificationId: string
    message: string
  } | null>(null)

  async function handleMarkRead(notificationId: string): Promise<void> {
    if (pendingIds.includes(notificationId)) return
    setPendingIds((ids) => [...ids, notificationId])
    setMarkFailure(null)
    try {
      await markReadAndReload(notificationId, () => {
        state.reload()
        unread.reload()
      })
    } catch (error) {
      setMarkFailure({ notificationId, message: toMarkReadError(error) })
    } finally {
      setPendingIds((ids) => ids.filter((id) => id !== notificationId))
    }
  }

  return (
    <section className="ov-section" aria-label="Detected changes">
      <div className="ov-section-head">
        <h2 className="type-subheading">Detected changes</h2>
        <div className="ov-row-side">
          {badge ? (
            <StatusChip label={badge} tone="info" className="ov-chip" />
          ) : null}
          <p className="ov-section-note">Latest observed policy versions.</p>
          <Link className="ov-link" to={ROUTES.activity}>
            View activity
          </Link>
        </div>
      </div>
      {state.isInitialLoading ? <SkeletonRows rows={2} /> : null}
      {state.status === 'error' && state.errorMessage ? (
        <ErrorState message={state.errorMessage} onRetry={state.reload} />
      ) : null}
      {state.isEmpty ? (
        <p className="ov-empty-note">
          No changes detected yet. The next observed version will appear here.
        </p>
      ) : null}
      {markFailure ? (
        <ErrorState
          message={markFailure.message}
          onRetry={() => void handleMarkRead(markFailure.notificationId)}
        />
      ) : null}
      {state.data && state.data.length > 0 ? (
        <ul className="ov-rows">
          {state.data.map((item) => (
            <li className="ov-row" key={item.id}>
              <div className="ov-row-main">
                <span aria-hidden="true">
                  <BellRing size={16} strokeWidth={1.8} />
                </span>
                <Link to={policyDetailPath(item.policyId)} className="ov-row-title">
                  {notificationPolicyName(directory, item)}
                </Link>
                <span className="ov-row-meta">
                  Version {item.versionNumber} detected ·{' '}
                  {formatRelativeTime(item.createdAt)}
                </span>
              </div>
              <div className="ov-row-side">
                <StatusChip
                  label={item.read ? 'Read' : 'New'}
                  tone={item.read ? 'neutral' : 'positive'}
                  className="ov-chip"
                />
                {canMarkNotificationRead(item) ? (
                  <Button
                    variant="ghost"
                    className="ov-btn ov-ghost"
                    isLoading={pendingIds.includes(item.id)}
                    onClick={() => void handleMarkRead(item.id)}
                  >
                    Mark as read
                  </Button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  )
}
