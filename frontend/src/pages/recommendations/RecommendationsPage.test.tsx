// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Policy, PrivacyPreference, RecommendationSummary } from '../../api/types'
import { listRecommendations } from '../../api/recommendations'
import { listImpactAssessments } from '../../api/impact'
import { listPolicies } from '../../api/policies'
import { listPrivacyPreferences } from '../../api/privacy'
import {
  recommendationWhyLine,
  RecommendationsPage,
  toRecommendationRowFacts,
} from './RecommendationsPage'
import { isActionableRecommendation } from '../../lib/recommendationDisplay'

vi.mock('../../api/recommendations', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/recommendations')>()
  return {
    ...actual,
    listRecommendations: vi.fn(),
  }
})

vi.mock('../../api/impact', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/impact')>()
  return {
    ...actual,
    listImpactAssessments: vi.fn(),
  }
})

vi.mock('../../api/policies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/policies')>()
  return {
    ...actual,
    listPolicies: vi.fn(),
  }
})

vi.mock('../../api/privacy', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/privacy')>()
  return {
    ...actual,
    listPrivacyPreferences: vi.fn(),
  }
})

const mockedListRecommendations = vi.mocked(listRecommendations)
const mockedListAssessments = vi.mocked(listImpactAssessments)
const mockedListPolicies = vi.mocked(listPolicies)
const mockedListPreferences = vi.mocked(listPrivacyPreferences)

const POLICY: Policy = {
  id: 'policy-1',
  name: 'Acme Privacy Policy',
  url: 'https://acme.example/privacy',
  status: 'ACTIVE',
  createdAt: '2026-11-04T10:00:00Z',
  updatedAt: '2026-11-04T10:00:00Z',
}

const CATALOG: PrivacyPreference[] = [
  {
    conceptCode: 'THIRD_PARTY_SHARING',
    label: 'Sharing with third parties',
    effectiveSensitivity: 4,
    explicit: true,
  },
]

function recommendation(
  overrides: Partial<RecommendationSummary> = {},
): RecommendationSummary {
  return {
    id: 'rec-1',
    assessmentId: 'assessment-1',
    ruleId: 'REC-REVIEW-SETTINGS',
    ruleOrder: 3,
    actionKind: 'REVIEW_SETTINGS',
    conceptCode: 'THIRD_PARTY_SHARING',
    personalizedNormalized: 64,
    personalizedBand: 'HIGH',
    recommendationRulesVersion: 1,
    createdAt: '2026-11-04T10:00:00Z',
    ...overrides,
  }
}

beforeEach(() => {
  mockedListRecommendations.mockReset().mockResolvedValue([])
  mockedListAssessments.mockReset().mockResolvedValue([])
  mockedListPolicies.mockReset().mockResolvedValue([])
  mockedListPreferences.mockReset().mockResolvedValue(CATALOG)
})

afterEach(() => {
  cleanup()
})

function renderPage(initialEntry = '/app/recommendations') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <RecommendationsPage />
    </MemoryRouter>,
  )
}

describe('isActionableRecommendation', () => {
  it('keeps actionable kinds and hides the closure row', () => {
    expect(isActionableRecommendation(recommendation())).toBe(true)
    expect(
      isActionableRecommendation(
        recommendation({ actionKind: 'NONE_REQUIRED', conceptCode: null }),
      ),
    ).toBe(false)
  })
})

describe('recommendationWhyLine', () => {
  it('names the concept when one is known, and stays honest otherwise', () => {
    const withConcept = recommendationWhyLine('HIGH', 'Sharing with third parties')
    expect(withConcept).toContain('Sharing with third parties')
    expect(withConcept).toContain('Significant privacy change')

    const without = recommendationWhyLine('HIGH', null)
    expect(without).toContain('Significant privacy change')
    expect(without).not.toContain('Triggered by the')
  })
})

describe('toRecommendationRowFacts', () => {
  it('resolves the policy name via the assessment lookup map', () => {
    const facts = toRecommendationRowFacts(
      recommendation(),
      { 'assessment-1': 'policy-1' },
      { 'policy-1': POLICY },
      {},
    )
    expect(facts.policyName).toBe('Acme Privacy Policy')
    expect(facts.policyKnown).toBe(true)
    expect(facts.headline).toBe('Review your settings')
    expect(facts.bandText).toBe('High')
  })

  it('falls back to the neutral name when the assessment is unknown', () => {
    const facts = toRecommendationRowFacts(
      recommendation({ assessmentId: 'missing' }),
      {},
      {},
      {},
    )
    expect(facts.policyName).toBe('Unknown policy')
    expect(facts.policyKnown).toBe(false)
  })
})

describe('RecommendationsPage', () => {
  it('renders open suggestions with humanized concepts, policy links, and detail links', async () => {
    mockedListRecommendations.mockResolvedValue([
      recommendation({}),
      recommendation({
        id: 'rec-2',
        actionKind: 'NONE_REQUIRED',
        conceptCode: null,
        personalizedBand: 'NONE',
        personalizedNormalized: 0,
      }),
    ])
    mockedListAssessments.mockResolvedValue([
      {
        id: 'assessment-1',
        policyId: 'policy-1',
        versionNumber: 2,
        previousVersionNumber: 1,
        aggregateScore: 72,
        aggregateBand: 'HIGH',
        personalizationRulesVersion: 1,
        createdAt: '2026-11-04T10:00:00Z',
      },
    ])
    mockedListPolicies.mockResolvedValue([POLICY])

    renderPage()

    expect(await screen.findByText('Review your settings')).toBeTruthy()
    expect(screen.getByText('Acme Privacy Policy')).toBeTruthy()

    // The closure row never appears as an action item.
    expect(screen.queryByText('No action required')).toBeNull()

    // Concept label comes from the backend catalog, not the raw code.
    expect(screen.getByText('Sharing with third parties')).toBeTruthy()
    expect(screen.queryByText('THIRD_PARTY_SHARING')).toBeNull()

    const detailsLink = screen
      .getAllByRole('link', { name: 'View details' })
      .find((link) => link.getAttribute('href') === '/app/recommendations/rec-1')
    expect(detailsLink).toBeTruthy()
    expect(
      screen
        .getAllByRole('link', { name: 'View assessment' })
        .some((link) => link.getAttribute('href') === '/app/assessments/assessment-1'),
    ).toBe(true)
  })

  it('shows the informative empty state when nothing is actionable', async () => {
    mockedListRecommendations.mockResolvedValue([
      recommendation({
        id: 'rec-none',
        actionKind: 'NONE_REQUIRED',
        conceptCode: null,
        personalizedBand: 'NONE',
        personalizedNormalized: 0,
      }),
    ])

    renderPage()

    expect(
      await screen.findByText('No suggestion needs action right now'),
    ).toBeTruthy()
  })

  it('surfaces backend failures with a retry', async () => {
    mockedListRecommendations.mockRejectedValue(new Error('down'))

    renderPage()

    expect(await screen.findByText(/Could not reach the server|down/)).toBeTruthy()
  })
})
