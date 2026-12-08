import { describe, expect, it } from 'vitest'
import type { ImpactAssessmentDetail } from '../../api/types'
import { assessmentWhyParagraph } from './assessmentNarrative'

function detail(
  overrides: Partial<ImpactAssessmentDetail> = {},
): ImpactAssessmentDetail {
  return {
    id: 'a-1',
    policyId: 'p-1',
    versionNumber: 2,
    previousVersionNumber: 1,
    aggregateScore: 72,
    aggregateBand: 'HIGH',
    personalizationRulesVersion: 1,
    createdAt: '2026-11-04T10:00:00Z',
    breakdowns: [],
    ...overrides,
  }
}

const LABELS: Record<string, string> = { LOCATION: 'Location data' }
const labelOf = (code: string | null | undefined): string | null =>
  code ? LABELS[code] ?? code : null

describe('assessmentWhyParagraph', () => {
  it('returns null without breakdown rows', () => {
    expect(assessmentWhyParagraph(detail(), labelOf)).toBeNull()
  })

  it('names the top factor and the sensitivity snapshot', () => {
    const text = assessmentWhyParagraph(
      detail({
        breakdowns: [
          {
            changeImpactId: 'ci-1',
            conceptCode: 'LOCATION',
            changeType: 'MODIFIED',
            systemNormalized: 40,
            systemBand: 'MEDIUM',
            systemRulesVersion: 1,
            effectiveSensitivity: 4,
            personalizedNormalized: 72,
            personalizedBand: 'HIGH',
            personalizationRulesVersion: 1,
          },
        ],
      }),
      labelOf,
    )!

    expect(text).toContain('Location data')
    expect(text).toContain('was modified')
    expect(text).toContain('sensitivity for it was set to 4 out of 5')
    expect(text).toContain('moved it to 72 (High)')
    expect(text).toContain('highest of these concept lines')
  })

  it('lists the remaining factors when several lines exist', () => {
    const text = assessmentWhyParagraph(
      detail({
        breakdowns: [
          {
            changeImpactId: 'ci-1',
            conceptCode: 'LOCATION',
            changeType: 'ADDED',
            systemNormalized: 40,
            systemBand: 'MEDIUM',
            systemRulesVersion: 1,
            effectiveSensitivity: 4,
            personalizedNormalized: 72,
            personalizedBand: 'HIGH',
            personalizationRulesVersion: 1,
          },
          {
            changeImpactId: 'ci-2',
            conceptCode: 'THIRD_PARTY_SHARING',
            changeType: 'ADDED',
            systemNormalized: 30,
            systemBand: 'MEDIUM',
            systemRulesVersion: 1,
            effectiveSensitivity: 3,
            personalizedNormalized: 45,
            personalizedBand: 'MEDIUM',
            personalizationRulesVersion: 1,
          },
        ],
      }),
      labelOf,
    )!

    expect(text).toContain('was added')
    expect(text).toContain('Other factors in this assessment: THIRD_PARTY_SHARING')
  })

  it('stays verbatim-honest for unknown change types', () => {
    const text = assessmentWhyParagraph(
      detail({
        breakdowns: [
          {
            changeImpactId: 'ci-1',
            conceptCode: 'LOCATION',
            changeType: 'REWRITTEN',
            systemNormalized: 40,
            systemBand: 'MEDIUM',
            systemRulesVersion: 1,
            effectiveSensitivity: 4,
            personalizedNormalized: 72,
            personalizedBand: 'HIGH',
            personalizationRulesVersion: 1,
          },
        ],
      }),
      labelOf,
    )!

    expect(text).toContain('changed (REWRITTEN)')
  })
})
