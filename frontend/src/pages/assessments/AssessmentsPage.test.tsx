// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ImpactAssessmentSummary, Policy } from '../../api/types'
import { listImpactAssessments } from '../../api/impact'
import { listPolicies } from '../../api/policies'
import { AssessmentsPage } from './AssessmentsPage'
import { assessmentPolicyName } from './assessmentPolicy'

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

const mockedListAssessments = vi.mocked(listImpactAssessments)
const mockedListPolicies = vi.mocked(listPolicies)

const DIRECTORY: Record<string, Policy> = {
  'policy-1': {
    id: 'policy-1',
    name: 'Acme Privacy Policy',
    url: 'https://acme.example/privacy',
    status: 'ACTIVE',
    createdAt: '2026-11-04T10:00:00Z',
    updatedAt: '2026-11-04T10:00:00Z',
  },
}

function assessment(
  overrides: Partial<ImpactAssessmentSummary>,
): ImpactAssessmentSummary {
  return {
    id: 'assessment-1',
    policyId: 'policy-1',
    versionNumber: 2,
    previousVersionNumber: 1,
    aggregateScore: 72,
    aggregateBand: 'HIGH',
    personalizationRulesVersion: 1,
    createdAt: '2026-11-04T10:00:00Z',
    ...overrides,
  }
}

beforeEach(() => {
  mockedListAssessments.mockReset().mockResolvedValue([])
  mockedListPolicies.mockReset().mockResolvedValue([])
})

afterEach(() => {
  cleanup()
})

describe('assessmentPolicyName', () => {
  it('shows Loading… while the directory loads, then resolves names', () => {
    const loading = assessmentPolicyName(DIRECTORY, 'policy-1', true)
    expect(loading).toEqual({ name: 'Loading…', known: false })

    const resolved = assessmentPolicyName(DIRECTORY, 'policy-1', false)
    expect(resolved).toEqual({ name: 'Acme Privacy Policy', known: true })
  })
})

describe('AssessmentsPage', () => {
  it('names assessments with the real policy and links to details and policy', async () => {
    mockedListAssessments.mockResolvedValue([
      assessment({}),
      assessment({
        id: 'assessment-2',
        policyId: 'policy-missing',
        aggregateBand: 'MEDIUM',
        aggregateScore: 40,
      }),
    ])
    mockedListPolicies.mockResolvedValue(
      Object.values(DIRECTORY),
    )

    render(
      <MemoryRouter>
        <AssessmentsPage />
      </MemoryRouter>,
    )

    await screen.findByText('Acme Privacy Policy')
    expect(screen.getByText('Unknown policy')).toBeTruthy()

    // Raw backend ids never reach the screen.
    expect(document.body.textContent).not.toContain('policy-1')
    expect(document.body.textContent).not.toContain('policy-missing')

    const nameLink = screen
      .getAllByRole('link')
      .find((link) => link.textContent === 'Acme Privacy Policy')
    expect(nameLink?.getAttribute('href')).toBe(
      '/app/assessments/assessment-1',
    )

    const policyLinks = screen
      .getAllByRole('link', { name: 'View policy' })
      .map((link) => link.getAttribute('href'))
    expect(policyLinks).toEqual([
      '/app/policies/policy-1',
      '/app/policies/policy-missing',
    ])
  })

  it('keeps the empty state informative for a new account', async () => {
    render(
      <MemoryRouter>
        <AssessmentsPage />
      </MemoryRouter>,
    )

    expect(
      await screen.findByText(
        'Once a tracked policy is checked and changes, its privacy impact is assessed and listed here.',
      ),
    ).toBeTruthy()
  })
})
