// @vitest-environment jsdom
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ImpactSummary,
  Notification,
  Policy,
  PolicyOverview,
} from '../../api/types'
import { getImpactSummary } from '../../api/impact'
import { listPolicies, getPolicyOverview } from '../../api/policies'
import {
  listNotifications,
  listUnreadNotifications,
} from '../../api/notifications'
import { listRecommendations } from '../../api/recommendations'
import { DashboardPage } from './DashboardPage'

vi.mock('../../api/policies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/policies')>()
  return {
    ...actual,
    listPolicies: vi.fn(),
    getPolicyOverview: vi.fn(),
  }
})

vi.mock('../../api/impact', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/impact')>()
  return {
    ...actual,
    getImpactSummary: vi.fn(),
    listImpactAssessments: vi.fn(),
  }
})

vi.mock('../../api/recommendations', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/recommendations')>()
  return {
    ...actual,
    listRecommendations: vi.fn(),
  }
})

vi.mock('../../api/notifications', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notifications')>()
  return {
    ...actual,
    listNotifications: vi.fn(),
    listUnreadNotifications: vi.fn(),
  }
})

const mockedListPolicies = vi.mocked(listPolicies)
const mockedGetPolicyOverview = vi.mocked(getPolicyOverview)
const mockedGetImpactSummary = vi.mocked(getImpactSummary)
const mockedListRecommendations = vi.mocked(listRecommendations)
const mockedListNotifications = vi.mocked(listNotifications)
const mockedListUnread = vi.mocked(listUnreadNotifications)

function overviewFor(policy: Policy): PolicyOverview {
  return {
    policyId: policy.id,
    name: policy.name,
    url: policy.url,
    status: policy.status,
    createdAt: policy.createdAt,
    updatedAt: policy.updatedAt,
    nextCheckAt: null,
    latestVersion: {
      versionNumber: 1,
      contentHash: 'hash-1',
      observedAt: policy.createdAt,
    },
    latestCheck: {
      id: `check-${policy.id}`,
      trigger: 'MANUAL',
      attemptNumber: 1,
      status: 'SUCCESS',
      failureKind: null,
      httpStatus: 200,
      bytesFetched: 1024,
      durationMs: 120,
      startedAt: policy.createdAt,
      completedAt: policy.createdAt,
    },
    latestImpact: null,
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

function summary(overrides: Partial<ImpactSummary> = {}): ImpactSummary {
  return {
    totalAssessments: 3,
    assessmentsByBand: [],
    maxAggregateScore: 80,
    actionableRecommendations: 1,
    latest: null,
    ...overrides,
  }
}

function notification(overrides: Partial<Notification>): Notification {
  return {
    id: 'notif-1',
    assessmentId: 'assessment-1',
    policyId: 'policy-1',
    versionNumber: 2,
    createdAt: '2026-11-04T10:00:00Z',
    readAt: null,
    read: false,
    ...overrides,
  }
}

function renderDashboard() {
  render(
    <MemoryRouter>
      <DashboardPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockedListPolicies.mockReset().mockResolvedValue([])
  mockedGetPolicyOverview.mockReset()
  mockedGetPolicyOverview.mockImplementation((policyId) =>
    Promise.resolve(overviewFor({ ...POLICY, id: policyId })),
  )
  mockedGetImpactSummary.mockReset().mockResolvedValue(summary())
  mockedListRecommendations.mockReset().mockResolvedValue([])
  mockedListNotifications.mockReset().mockResolvedValue([])
  mockedListUnread.mockReset().mockResolvedValue([])
})

afterEach(() => {
  cleanup()
})

describe('DashboardPage first-time onboarding', () => {
  it('shows setup guidance and honest zero figures for an empty account', async () => {
    renderDashboard()

    expect((await screen.findAllByRole('list')).length).toBeGreaterThan(0)
    // One add action lives in the welcome block; onboarding does not repeat it.
    expect(screen.getAllByRole('link', { name: 'Add a policy' })).toHaveLength(1)
    expect(
      screen.queryByRole('link', { name: 'Add your first policy' }),
    ).toBeNull()
    expect(
      screen.getByRole('link', { name: 'See how SoubhNiyam works' }),
    ).toBeTruthy()
    expect(screen.getByText('Set up your workspace')).toBeTruthy()
    expect(screen.getByText('Your workspace activity')).toBeTruthy()

    // The snapshot reports real zeros; no populated panels are shown.
    expect(screen.getByText('Tracked policies')).toBeTruthy()
    expect(screen.getByText('Detected changes')).toBeTruthy()
    expect(screen.queryByRole('region', { name: 'Impact overview' })).toBeNull()
    expect(screen.queryByText('Needs attention')).toBeNull()
    expect(screen.queryByText('Recent activity')).toBeNull()
  })
})

describe('DashboardPage with tracked policies', () => {
  it('leads with Needs attention and keeps figures as the trailing section', async () => {
    mockedListPolicies.mockResolvedValue([POLICY])
    mockedListNotifications.mockResolvedValue([notification({})])

    renderDashboard()

    // The name appears in several panels: latest impact, policy list,
    // activity feed.
    await screen.findAllByText('Acme Privacy Policy')

    expect(screen.getByRole('region', { name: 'Impact overview' })).toBeTruthy()
    expect(screen.getByText('Needs attention')).toBeTruthy()

    // Panels first, figures last.
    const needsAttention = screen.getByText('Needs attention')
    const keyFigures = screen.getByRole('region', { name: 'Impact overview' })
    expect(
      needsAttention.compareDocumentPosition(keyFigures) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it('fetches the unread feed with an honest full-page size', async () => {
    mockedListPolicies.mockResolvedValue([POLICY])
    renderDashboard()

    await screen.findAllByText('Acme Privacy Policy')

    await waitFor(() =>
      expect(mockedListUnread).toHaveBeenCalledWith(
        { page: 0, size: 100 },
        expect.anything(),
      ),
    )
  })
})
