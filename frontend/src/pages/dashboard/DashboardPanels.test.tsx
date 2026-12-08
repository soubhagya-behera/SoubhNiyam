// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type {
  ImpactAssessmentSummary,
  Notification,
  Policy,
  RecommendationSummary,
} from '../../api/types'
import { listImpactAssessments } from '../../api/impact'
import {
  listNotifications,
  listUnreadNotifications,
  markNotificationRead,
} from '../../api/notifications'
import { listRecommendations } from '../../api/recommendations'
import {
  NotificationsPanel,
  RecommendationsPanel,
} from './DashboardPanels'

vi.mock('../../api/notifications', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/notifications')>()
  return {
    ...actual,
    listNotifications: vi.fn(),
    listUnreadNotifications: vi.fn(),
    markNotificationRead: vi.fn(),
  }
})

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

const mockedListRecommendations = vi.mocked(listRecommendations)
const mockedListImpactAssessments = vi.mocked(listImpactAssessments)
const mockedListNotifications = vi.mocked(listNotifications)
const mockedListUnread = vi.mocked(listUnreadNotifications)
const mockedMarkRead = vi.mocked(markNotificationRead)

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

function assessmentSummary(
  id: string,
  policyId: string,
): ImpactAssessmentSummary {
  return {
    id,
    policyId,
    versionNumber: 2,
    previousVersionNumber: 1,
    aggregateScore: 40,
    aggregateBand: 'MEDIUM',
    personalizationRulesVersion: 1,
    createdAt: '2026-11-04T10:00:00Z',
  }
}

function recommendation(
  overrides: Partial<RecommendationSummary>,
): RecommendationSummary {
  return {
    id: 'rec-1',
    assessmentId: 'assessment-1',
    ruleId: 'REC-SHARING-OPT-OUT',
    ruleOrder: 2,
    actionKind: 'OPT_OUT_SHARING',
    conceptCode: 'THIRD_PARTY_SHARING',
    personalizedNormalized: 72,
    personalizedBand: 'HIGH',
    recommendationRulesVersion: 1,
    createdAt: '2026-11-04T10:00:00Z',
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

function renderWithDirectory(
  node: (directory: Record<string, Policy>) => React.ReactElement,
  directory = DIRECTORY,
) {
  return render(<MemoryRouter>{node(directory)}</MemoryRouter>)
}

beforeEach(() => {
  mockedListRecommendations.mockReset().mockResolvedValue([])
  mockedListImpactAssessments.mockReset().mockResolvedValue([])
  mockedListNotifications.mockReset().mockResolvedValue([])
  mockedListUnread.mockReset().mockResolvedValue([])
  mockedMarkRead.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('RecommendationsPanel policy naming', () => {
  it('names the affected policy and hides the NONE_REQUIRED closure row', async () => {
    mockedListRecommendations.mockResolvedValue([
      recommendation({}),
      recommendation({
        id: 'rec-none',
        assessmentId: 'assessment-2',
        actionKind: 'NONE_REQUIRED',
        ruleId: 'REC-NONE-REQUIRED',
        ruleOrder: 4,
        conceptCode: null,
        personalizedBand: 'NONE',
        personalizedNormalized: 5,
      }),
    ])
    mockedListImpactAssessments.mockResolvedValue([
      assessmentSummary('assessment-1', 'policy-1'),
    ])

    renderWithDirectory(
      (directory) => <RecommendationsPanel directory={directory} />,
    )

    await screen.findByText('Acme Privacy Policy')
    expect(
      screen.getByText(/Opt out of data sharing — THIRD_PARTY_SHARING —/),
    ).toBeTruthy()
    expect(screen.queryByText('No action required')).toBeNull()
    // The affected policy is reachable through its real detail page.
    const policyLink = screen
      .getAllByRole('link')
      .find((link) => link.textContent?.includes('Acme Privacy Policy'))
    expect(policyLink).toBeTruthy()
    expect(policyLink?.getAttribute('href')).toBe(
      '/app/recommendations/rec-1',
    )
  })

  it('falls back to a neutral name without a link when no policy matches', async () => {
    mockedListRecommendations.mockResolvedValue([recommendation({})])
    // The assessment maps to a policy id the directory does not know.
    mockedListImpactAssessments.mockResolvedValue([
      assessmentSummary('assessment-1', 'policy-missing'),
    ])

    renderWithDirectory((directory) => (
      <RecommendationsPanel directory={directory} />
    ))

    await screen.findByText('Unknown policy')
    expect(screen.queryByRole('link', { name: /Unknown policy/ })).toBeNull()
    expect(document.body.textContent).not.toContain('policy-missing')
  })
})

describe('NotificationsPanel policy naming and unread count', () => {
  function renderPanel() {
    return render(
      <MemoryRouter>
        <NotificationsPanel directory={DIRECTORY} />
      </MemoryRouter>,
    )
  }

  it('shows the real policy name and an accurate unread count from the unread feed', async () => {
    mockedListNotifications.mockResolvedValue([
      notification({}),
      notification({ id: 'notif-2', read: true, readAt: '2026-11-04T11:00:00Z' }),
    ])
    // The badge reflects the unread feed, not the full feed: one row.
    mockedListUnread.mockResolvedValue([notification({})])

    renderPanel()

    await screen.findAllByText('Acme Privacy Policy')
    expect(mockedListUnread).toHaveBeenCalledWith(
      { page: 0, size: 100 },
      expect.anything(),
    )
    expect(screen.getByText('1 unread')).toBeTruthy()
    expect(screen.getAllByText('Acme Privacy Policy')).toHaveLength(2)
    // No raw policy or assessment UUIDs in the feed.
    expect(document.body.textContent).not.toContain('policy-1')
  })

  it('hides the unread badge when nothing is unread', async () => {
    mockedListNotifications.mockResolvedValue([
      notification({ read: true, readAt: '2026-11-04T11:00:00Z' }),
    ])
    mockedListUnread.mockResolvedValue([])

    renderPanel()

    await screen.findByText('Acme Privacy Policy')
    expect(screen.queryByText(/unread/)).toBeNull()
  })

  it('labels a full unread page as a lower bound rather than a total', async () => {
    mockedListNotifications.mockResolvedValue([notification({})])
    mockedListUnread.mockResolvedValue(
      Array.from({ length: 100 }, (_, index) =>
        notification({ id: `notif-${index}` }),
      ),
    )

    renderPanel()

    await screen.findByText('100+ unread')
  })

  it('reloads the unread feed too after marking a notification read', async () => {
    mockedListNotifications.mockResolvedValue([notification({})])
    mockedListUnread
      .mockResolvedValueOnce([notification({})])
      .mockResolvedValueOnce([])
    mockedMarkRead.mockResolvedValue(
      notification({ read: true, readAt: '2026-11-04T11:00:00Z' }),
    )

    renderPanel()

    await screen.findByText('Acme Privacy Policy')
    fireEvent.click(screen.getByRole('button', { name: 'Mark as read' }))

    await waitFor(() => expect(mockedListUnread).toHaveBeenCalledTimes(2))
    expect(mockedListNotifications).toHaveBeenCalledTimes(2)
    // The badge disappears once the unread feed reloads to empty.
    await waitFor(() =>
      expect(screen.queryByText(/unread/)).toBeNull(),
    )
  })
})
