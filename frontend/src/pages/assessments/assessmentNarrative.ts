import type { ImpactAssessmentDetail } from '../../api/types'
import { bandLabel, changeTypeLabel } from '../../lib/format'

/**
 * The plain-language "why this score" paragraph for an assessment.
 *
 * Every clause is derived from persisted facts on the detail payload —
 * the ranked breakdown lines, the recorded sensitivity snapshot, and
 * the aggregate band — recomputed for phrasing only, never for
 * substance. The aggregate score is the maximum line score after
 * personalization (the engine's MAX rule), so "highest line wins" is
 * the honest description of how the overall number arose.
 *
 * Returns null when there is nothing to explain (no breakdown rows).
 */
export function assessmentWhyParagraph(
  detail: ImpactAssessmentDetail,
  labelOf: (code: string | null | undefined, fallback?: string) => string | null,
): string | null {
  const top = detail.breakdowns[0]
  if (!top) return null

  const conceptLabel = labelOf(top.conceptCode) ?? top.conceptCode
  const changePhrase = changePhraseOf(top.changeType)
  const systemBand = bandLabel(top.systemBand)
  const personalizedBand = bandLabel(top.personalizedBand)

  const opening = `The highest-scoring factor was your ${conceptLabel} data, whose wording ${changePhrase}.`
  const personalization = `At assessment time your sensitivity for it was set to ${top.effectiveSensitivity} out of 5: the engine's own reading scored ${top.systemNormalized} (${systemBand}), and your profile moved it to ${top.personalizedNormalized} (${personalizedBand}).`
  const aggregate = `The overall score of ${detail.aggregateScore} is the highest of these concept lines — the engine reports the strongest effect rather than an average.`

  if (detail.breakdowns.length === 1) {
    return `${opening} ${personalization} ${aggregate}`
  }

  const extraConcepts = detail.breakdowns
    .slice(1)
    .map((row) => labelOf(row.conceptCode) ?? row.conceptCode)
  const also = `Other factors in this assessment: ${extraConcepts.join(', ')}.`

  return `${opening} ${personalization} ${aggregate} ${also}`
}

/** "was modified"-style phrase for a change type, safe for free-form values. */
function changePhraseOf(changeType: string): string {
  switch (changeType) {
    case 'MODIFIED':
      return 'was modified'
    case 'ADDED':
      return 'was added'
    case 'REMOVED':
      return 'was removed'
    default:
      return `changed (${changeTypeLabel(changeType)})`
  }
}
