import { actionKindLabel, formatRelativeTime } from './format'
import type {
  ImpactAssessmentSummary,
  RecommendationSummary,
} from '../api/types'

/**
 * Shared display helpers for recommendation rows.
 *
 * Recommendation summaries identify their assessment but carry no policy
 * id, so every surface that names the affected policy resolves
 * `assessmentId -> policyId` through the assessments feed and then the
 * policy directory. These helpers are the single implementation of that
 * chain; the dashboard panel and the Recommended actions page both use
 * them, so the two surfaces cannot drift apart.
 */

/**
 * Largest page the assessments feed accepts for the recommendation
 * policy lookup. Assessment summaries carry `assessmentId -> policyId`,
 * which is how recommendation rows resolve a policy id.
 */
export const RECOMMENDATION_POLICY_LOOKUP_PAGE_SIZE = 100

/**
 * assessmentId -> policyId for the assessments that recommendations
 * reference. Bounded to the first page of the assessments feed;
 * recommendations beyond that resolve to the neutral fallback rather
 * than an invented association.
 */
export function toAssessmentPolicyMap(
  assessments: ImpactAssessmentSummary[] | null | undefined,
): Record<string, string> {
  const map: Record<string, string> = {}
  if (!assessments) return map
  for (const assessment of assessments) {
    map[assessment.id] = assessment.policyId
  }
  return map
}

/**
 * Whether a recommendation row belongs in an "actionable" list: the
 * assessment-level `NONE_REQUIRED` closure row is not something to act
 * on, so it is excluded exactly as the actionable count in the impact
 * summary defines it.
 */
export function isActionableRecommendation(
  item: RecommendationSummary,
): boolean {
  return item.actionKind !== 'NONE_REQUIRED'
}

/**
 * Standard meta line under a recommendation row:
 * `{Action label} — {concept} — {age}`.
 *
 * `conceptCode` is `null` for recommendations that belong to no single
 * concept (including the `NONE_REQUIRED` closure row), so the line
 * omits the concept segment instead of printing a literal "null".
 */
export function recommendationMetaLine(
  actionKind: string,
  conceptCode: string | null,
  createdAt: string,
): string {
  const action = actionKindLabel(actionKind)
  const age = formatRelativeTime(createdAt)
  return conceptCode ? `${action} — ${conceptCode} — ${age}` : `${action} — ${age}`
}
