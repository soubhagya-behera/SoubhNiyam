import type { PolicyOverview } from '../api/types'

/**
 * Failure wording kept local to the policy monitoring view so this module
 * does not depend on helpers added to the shared formatter by unmerged work.
 */
function checkFailureKindLabel(failureKind: string | null | undefined): string {
  switch (failureKind) {
    case 'TRANSIENT':
      return 'the document could not be fetched this time (temporary)'
    case 'PERMANENT':
      return 'the document could not be fetched (permanent)'
    default:
      return 'the reason was not recorded'
  }
}

/**
 * The single derivation of a policy's monitoring truth.
 *
 * Everything here comes from `GET /api/v1/policies/{id}/overview` only —
 * never from an assumption that "monitoring is running". The same view
 * backs the Overview page, the My Policies list, and the policy detail
 * page, so the wording cannot drift between surfaces.
 *
 * `chipLabel`/`chipTone`/`line` are pinned by tests (they are the badge
 * language used across the product); `nextAction` and `urgency` are
 * additive presentation hints for list views.
 */
export interface MonitoringAction {
  /** Button-style label for the concrete next step. */
  label: string
  /** One honest sentence about what the step does. */
  hint: string
}

export interface MonitoringView {
  /** Plain sentence describing the recorded state. */
  line: string
  /** Short badge label. */
  chipLabel: string
  chipTone: 'positive' | 'neutral' | 'info' | 'accent'
  /** True when the chip must read as an alarm instead of a status. */
  chipDanger?: boolean
  /** The concrete next step, when one exists. */
  nextAction?: MonitoringAction
  /**
   * Sort weight for lists: lower is more urgent (failed checks first,
   * archived last). Absent states should not be ranked at all.
   */
  urgency: number
}

/**
 * The monitoring reality for one policy, spoken in plain sentences.
 *
 * - An archived policy says tracking is paused.
 * - An active policy without a single check asks for its baseline.
 * - Failures are named as failures; unchanged checks stay factual.
 * - The wording never claims a scheduler is running: the "next check"
 *   fact is rendered separately from the recorded `nextCheckAt`.
 */
export function monitoringState(
  overview: Pick<PolicyOverview, 'status' | 'latestCheck'> | null | undefined,
): MonitoringView | null {
  if (!overview) return null

  if (overview.status === 'ARCHIVED') {
    return {
      line: 'Tracking is paused — archived policies are not checked. The recorded history stays available.',
      chipLabel: 'Paused',
      chipTone: 'neutral',
      urgency: 40,
    }
  }
  if (overview.status !== 'ACTIVE') return null

  const check = overview.latestCheck
  if (!check) {
    return {
      line: 'Registered, but no check has run yet. Run Check now to save the first baseline — the comparison history starts with it.',
      chipLabel: 'Needs baseline',
      chipTone: 'accent',
      nextAction: {
        label: 'Run the first check',
        hint: 'Check now fetches the document and saves version 1 as the baseline.',
      },
      urgency: 10,
    }
  }
  if (check.status === 'FAILED') {
    return {
      line: `Last check failed — ${checkFailureKindLabel(check.failureKind ?? '')}`.trim(),
      chipLabel: 'Check failed',
      chipTone: 'neutral',
      chipDanger: true,
      nextAction: {
        label: 'Retry the check',
        hint: 'A retry re-fetches the document; temporary failures often clear on their own.',
      },
      urgency: 0,
    }
  }
  if (check.status === 'PENDING' || check.status === 'IN_PROGRESS') {
    return {
      line: 'A check is running right now; this page updates when it completes.',
      chipLabel: 'Checking',
      chipTone: 'info',
      urgency: 20,
    }
  }
  if (check.status === 'SKIPPED_UNCHANGED') {
    return {
      line: 'Checked — the document was unchanged at the last fetch.',
      chipLabel: 'No changes',
      chipTone: 'positive',
      urgency: 30,
    }
  }
  return {
    line: 'Checked — the last fetch recorded the current version.',
    chipLabel: 'Watching changed content',
    chipTone: 'positive',
    urgency: 30,
  }
}

/**
 * Whether a monitoring view represents a situation the user should act
 * on: a failed check or a missing baseline. Used by the Overview and My
 * Policies lists to count "needs attention" without inventing states.
 */
export function monitoringNeedsAttention(
  view: MonitoringView | null | undefined,
): boolean {
  return view !== null && view !== undefined && view.urgency <= 10
}
