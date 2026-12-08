// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ImpactAssessmentDetail,
  Policy,
  PolicyVersionDiff,
} from '../../api/types'
import { getImpactAssessment } from '../../api/impact'
import { listPolicies, getVersionDiff } from '../../api/policies'
import { listRecommendations } from '../../api/recommendations'
import { listPrivacyPreferences } from '../../api/privacy'
import { AssessmentDetailPage } from './AssessmentDetailPage'

vi.mock('../../api/impact', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/impact')>()
  return {
    ...actual,
    getImpactAssessment: vi.fn(),
  }
})

vi.mock('../../api/policies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/policies')>()
  return {
    ...actual,
    listPolicies: vi.fn(),
    getVersionDiff: vi.fn(),
  }
})

vi.mock('../../api/recommendations', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/recommendations')>()
  return {
    ...actual,
    listRecommendations: vi.fn(),
  }
})

vi.mock('../../api/privacy', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/privacy')>()
  return {
    ...actual,
    listPrivacyPreferences: vi.fn(),
  }
})

const mockedGetDetail = vi.mocked(getImpactAssessment)
const mockedListPolicies = vi.mocked(listPolicies)
const mockedGetVersionDiff = vi.mocked(getVersionDiff)
const mockedListRecommendations = vi.mocked(listRecommendations)
const mockedGetPrivacyPreferences = vi.mocked(listPrivacyPreferences)

function detail(overrides: Partial<ImpactAssessmentDetail>) {
  return {
    id: 'assessment-1',
    policyId: 'policy-1',
    versionNumber: 2,
    previousVersionNumber: 1,
    aggregateScore: 72,
    aggregateBand: 'HIGH',
    personalizationRulesVersion: 1,
    createdAt: '2026-11-04T10:00:00Z',
    breakdowns: [],
    ...overrides,
  } satisfies ImpactAssessmentDetail
}

function diff(): PolicyVersionDiff {
  return {
    policyId: 'policy-1',
    fromVersion: 1,
    toVersion: 2,
    fromVersionId: 'version-1',
    toVersionId: 'version-2',
    changes: [
      {
        id: 'change-1',
        changeType: 'MODIFIED',
        changeOrder: 0,
        oldText: 'We may sell your data.',
        newText: 'We never sell your data.',
        versionNumber: 2,
        newVersionId: 'version-2',
      },
    ],
  }
}

const POLICY: Policy = {
  id: 'policy-1',
  name: 'Acme Privacy Policy',
  url: 'https://acme.example/privacy',
  status: 'ACTIVE',
  createdAt: '2026-11-04T10:00:00Z',
  updatedAt: '2026-11-04T10:00:00Z',
}

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/app/assessments/assessment-1']}>
      <Routes>
        <Route
          path="/app/assessments/:assessmentId"
          element={<AssessmentDetailPage />}
        />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockedGetDetail.mockReset()
  mockedListPolicies.mockReset().mockResolvedValue([])
  mockedGetVersionDiff.mockReset().mockResolvedValue(diff())
  mockedListRecommendations.mockReset().mockResolvedValue([])
  mockedGetPrivacyPreferences.mockReset().mockResolvedValue([])
})

afterEach(() => {
  cleanup()
})

describe('AssessmentDetailPage policy naming', () => {
  it('titles the page with the real policy name when the directory knows it', async () => {
    mockedGetDetail.mockResolvedValue(detail({}))
    mockedListPolicies.mockResolvedValue([POLICY])

    renderPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Acme Privacy Policy' }),
    ).toBeTruthy()
    expect(screen.getByText('High impact · v1 → v2')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'View policy' }).getAttribute('href'),
    ).toBe('/app/policies/policy-1')

    // The raw UUID only appears in link targets, never as text.
    expect(document.body.textContent).not.toContain('policy-1')
  })

  it('falls back to the band-and-score title without printing an id', async () => {
    mockedGetDetail.mockResolvedValue(detail({}))
    mockedListPolicies.mockResolvedValue([])

    renderPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'High · 72' }),
    ).toBeTruthy()
    expect(screen.getByText('v1 → v2')).toBeTruthy()
    expect(document.body.textContent).not.toContain('policy-1')
  })
})

describe('AssessmentDetailPage change context', () => {
  it('shows the exact before/after text the assessment scored', async () => {
    mockedGetDetail.mockResolvedValue(detail({}))

    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'What changed' }),
    ).toBeTruthy()
    expect(await screen.findByText('We never sell your data.')).toBeTruthy()
    expect(screen.getByText('We may sell your data.')).toBeTruthy()
  })

  it('stays honest when the diff cannot be loaded', async () => {
    mockedGetDetail.mockResolvedValue(detail({}))
    mockedGetVersionDiff.mockRejectedValue(new Error('boom'))

    renderPage()

    expect(
      await screen.findByText(/before\/after text for this transition is not available/),
    ).toBeTruthy()
  })
})

describe('AssessmentDetailPage why narrative', () => {
  it('explains the score from the persisted breakdown facts', async () => {
    mockedGetDetail.mockResolvedValue(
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
    )

    renderPage()

    const why = await screen.findByText(/highest-scoring factor was your LOCATION data/)
    expect(why.textContent).toContain('sensitivity for it was set to 4 out of 5')
    expect(why.textContent).toContain('the engine reports the strongest effect')
  })

  it('labels concept codes with the catalog name', async () => {
    mockedGetDetail.mockResolvedValue(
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
    )
    mockedGetPrivacyPreferences.mockResolvedValue([
      {
        conceptCode: 'LOCATION',
        label: 'Location data',
        effectiveSensitivity: 4,
        explicit: false,
      },
    ])

    renderPage()

    await screen.findByText(/highest-scoring factor was your Location data/)
    expect(screen.getAllByText(/Location data/).length).toBeGreaterThan(0)
    expect(document.body.textContent).not.toContain('LOCATION')
  })
})
