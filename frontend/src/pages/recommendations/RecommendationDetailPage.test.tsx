// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Policy, RecommendationDetail } from '../../api/types'
import { listPolicies } from '../../api/policies'
import { getRecommendationDetail } from '../../api/recommendations'
import { listPrivacyPreferences } from '../../api/privacy'
import {
  toRecommendationFacts,
  RecommendationDetailPage,
} from './RecommendationDetailPage'

vi.mock('../../api/recommendations', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/recommendations')>()
  return {
    ...actual,
    getRecommendationDetail: vi.fn(),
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

const mockedGetDetail = vi.mocked(getRecommendationDetail)
const mockedListPolicies = vi.mocked(listPolicies)
const mockedGetPrivacyPreferences = vi.mocked(listPrivacyPreferences)

function detail(overrides: Partial<RecommendationDetail>) {
  return {
    id: 'rec-1',
    assessmentId: 'assessment-1',
    policyId: 'policy-1',
    versionNumber: 2,
    ruleId: 'REC-SHARING-OPT-OUT',
    ruleOrder: 2,
    actionKind: 'OPT_OUT_SHARING',
    conceptCode: 'THIRD_PARTY_SHARING',
    personalizedNormalized: 72,
    personalizedBand: 'HIGH',
    recommendationRulesVersion: 1,
    createdAt: '2026-11-04T10:00:00Z',
    ...overrides,
  } satisfies RecommendationDetail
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
    <MemoryRouter initialEntries={['/app/recommendations/rec-1']}>
      <Routes>
        <Route
          path="/app/recommendations/:recommendationId"
          element={<RecommendationDetailPage />}
        />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockedGetDetail.mockReset()
  mockedListPolicies.mockReset().mockResolvedValue([])
  mockedGetPrivacyPreferences.mockReset().mockResolvedValue([
    {
      conceptCode: 'THIRD_PARTY_SHARING',
      label: 'Third-party sharing',
      effectiveSensitivity: 4,
      explicit: false,
    },
  ])
})

afterEach(() => {
  cleanup()
})

describe('toRecommendationFacts policy resolution', () => {
  it('resolves real names from the directory and falls back without an id', () => {
    const known = toRecommendationFacts(
      detail({}),
      { 'policy-1': POLICY },
    )
    expect(known.policyName).toBe('Acme Privacy Policy')
    expect(known.policyKnown).toBe(true)

    const unknown = toRecommendationFacts(detail({}), {})
    expect(unknown.policyName).toBe('Unknown policy')
    expect(unknown.policyKnown).toBe(false)
    expect(unknown.policyPath).toBe('/app/policies/policy-1')

    const undirected = toRecommendationFacts(detail({}))
    expect(undirected.policyKnown).toBe(false)
  })
})

describe('RecommendationDetailPage', () => {
  it('names the affected policy and links both policy and assessment', async () => {
    mockedGetDetail.mockResolvedValue(detail({}))
    mockedListPolicies.mockResolvedValue([POLICY])

    renderPage()

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Opt out of data sharing',
      }),
    ).toBeTruthy()
    expect(
      screen.getByText('Acme Privacy Policy · Version 2'),
    ).toBeTruthy()

    const sourcePolicy = screen
      .getAllByRole('link')
      .find((link) => link.textContent === 'Acme Privacy Policy')
    expect(sourcePolicy?.getAttribute('href')).toBe('/app/policies/policy-1')
    expect(
      screen.getByRole('link', { name: 'View assessment' }).getAttribute('href'),
    ).toBe('/app/assessments/assessment-1')

    expect(document.body.textContent).not.toContain('policy-1')
    expect(document.body.textContent).not.toContain('assessment-1')
  })

  it('keeps the neutral fallback and version-only description without a directory match', async () => {
    mockedGetDetail.mockResolvedValue(detail({}))

    renderPage()

    await screen.findByRole('heading', {
      level: 1,
      name: 'Opt out of data sharing',
    })
    expect(screen.getByText('Unknown policy')).toBeTruthy()
    expect(screen.getByText('Version 2')).toBeTruthy()
    expect(screen.queryByRole('link', { name: /Unknown policy/ })).toBeNull()
    expect(
      screen.getByRole('link', { name: 'View assessment' }).getAttribute('href'),
    ).toBe('/app/assessments/assessment-1')
  })

  it('explains the action in plain language with concrete next steps', async () => {
    mockedGetDetail.mockResolvedValue(detail({}))

    renderPage()

    expect(
      await screen.findByRole('heading', { name: 'What is recommended' }),
    ).toBeTruthy()
    expect(screen.getAllByText(/Opt out of data sharing/).length).toBeGreaterThan(0)
    expect(
      screen.getByText(/shares data with third parties/),
    ).toBeTruthy()

    const steps = screen
      .getAllByRole('listitem')
      .map((li) => li.textContent)
    expect(steps.some((step) => step?.includes('privacy settings'))).toBe(true)
  })

  it('folds the engine rule identifiers into technical details', async () => {
    mockedGetDetail.mockResolvedValue(detail({}))

    renderPage()

    await screen.findByRole('heading', { name: 'What is recommended' })

    const ruleHeading = screen.queryByRole('heading', { name: 'Rule' })
    expect(ruleHeading).toBeNull()

    const disclosure = screen.getByText('Technical details')
    fireEvent.click(disclosure)
    expect(screen.getByText('REC-SHARING-OPT-OUT')).toBeTruthy()
  })

  it('labels the concept via the shared catalog', async () => {
    mockedGetDetail.mockResolvedValue(detail({}))

    renderPage()

    expect(
      await screen.findByText('Third-party sharing'),
    ).toBeTruthy()
  })
})
