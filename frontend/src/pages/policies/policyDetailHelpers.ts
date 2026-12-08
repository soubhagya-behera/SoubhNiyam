import { isApiError, toErrorMessage } from '../../api/errors'
import type { PolicyStatus, PolicyVersionSummary } from '../../api/types'

/**
 * Pure policy-detail helpers.
 *
 * Kept separate from the page so the lifecycle and diff rules can be tested
 * without rendering the report, and so the page file stays focused on layout.
 */

/** `ACTIVE` policies can be archived; `ARCHIVED` ones can be reactivated. */
export function lifecycleAction(
  status: PolicyStatus | null | undefined,
): 'archive' | 'reactivate' | null {
  if (status === 'ACTIVE') return 'archive'
  if (status === 'ARCHIVED') return 'reactivate'
  return null
}

/** A missing policy is named plainly; every other failure speaks for itself. */
export function toLifecycleError(error: unknown): string {
  if (isApiError(error) && error.status === 404) {
    return 'This policy no longer exists. It may have been removed.'
  }
  return toErrorMessage(error)
}

/** Manual checks only for active policies that are not already busy. */
export function checkNowEnabled(
  status: PolicyStatus | null | undefined,
  busy: boolean,
): boolean {
  return status === 'ACTIVE' && !busy
}

/** Terminal check outcomes in plain language; unknown values stay verbatim. */
export function checkOutcomeLabel(outcome: string): string {
  switch (outcome) {
    case 'FIRST_VERSION':
      return 'First version recorded'
    case 'NEW_VERSION':
      return 'New version detected'
    case 'UNCHANGED':
      return 'No changes since last check'
    default:
      return outcome
  }
}

/** The backend feed is ascending; the report reads newest-first. */
export function sortVersionsNewestFirst(
  versions: PolicyVersionSummary[],
): PolicyVersionSummary[] {
  return [...versions].sort((a, b) => b.versionNumber - a.versionNumber)
}

/** Default diff selection: the two newest distinct version numbers. */
export function latestAdjacentPair(
  versions: PolicyVersionSummary[],
): { from: number; to: number } | null {
  const numbers = [...new Set(versions.map((version) => version.versionNumber))].sort(
    (a, b) => b - a,
  )
  const [to, from] = numbers
  if (to === undefined || from === undefined) return null
  return { from, to }
}

/** The backend compares adjacent 1-based version numbers only. */
export function validateDiffPair(
  from: number | null,
  to: number | null,
): string | null {
  if (from === null || to === null) {
    return 'Select two versions to compare.'
  }
  if (to !== from + 1) {
    return 'Only adjacent versions can be compared, for example v2 and v3.'
  }
  return null
}
