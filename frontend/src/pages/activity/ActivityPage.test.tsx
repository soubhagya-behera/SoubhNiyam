// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { AuditEvent } from '../../api/types'
import { ActivityPage } from './ActivityPage'
import { listAuditEvents } from '../../api/audit'

vi.mock('../../api/audit', () => ({
  AUDIT_FEED_PAGE_SIZE: 25,
  listAuditEvents: vi.fn(),
}))

vi.mock('../../api/privacy', () => ({
  listPrivacyPreferences: vi.fn().mockResolvedValue([]),
}))

const mockedListAuditEvents = vi.mocked(listAuditEvents)

function makeEvent(index: number): AuditEvent {
  return {
    id: `event-${index}`,
    occurredAt: '2026-10-07T10:00:00Z',
    eventType: `EVENT_${index}`,
    resourceType: 'USER',
    resourceId: `user-${index}`,
    metadata: null,
    prevHash: null,
    eventHash: `hash-${index}`,
  }
}

function makePage(start: number, count: number): AuditEvent[] {
  return Array.from({ length: count }, (_, offset) => makeEvent(start + offset))
}

function listItemOrder(): string[] {
  return screen
    .getAllByRole('listitem')
    .map((item) => item.textContent ?? '')
}

function expand(): void {
  fireEvent.click(screen.getByRole('button', { name: 'See more' }))
}

beforeEach(() => {
  mockedListAuditEvents.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('ActivityPage initial five-record view', () => {
  it('loads page 0 and renders only the five newest records, in order', async () => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 25))

    render(<ActivityPage />)

    await screen.findByText('EVENT_0')
    expect(mockedListAuditEvents).toHaveBeenCalledTimes(1)
    expect(mockedListAuditEvents).toHaveBeenCalledWith(
      { page: 0, size: 25 },
      expect.anything(),
    )
    const order = listItemOrder()
    expect(order).toHaveLength(5)
    expect(order[0]).toContain('EVENT_0')
    expect(order[4]).toContain('EVENT_4')
    expect(screen.queryByText('EVENT_5')).toBeNull()
    expect(screen.getByRole('button', { name: 'See more' })).toBeDefined()
  })

  it('connects the toggle to the feed with aria-expanded and aria-controls', async () => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 25))

    render(<ActivityPage />)
    await screen.findByText('EVENT_0')

    const toggle = screen.getByRole('button', { name: 'See more' })
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(toggle.getAttribute('aria-controls')).toBe('activity-feed')
    expect(document.getElementById('activity-feed')).not.toBeNull()

    expand()
    expect(
      screen.getByRole('button', { name: 'Show less' }).getAttribute('aria-expanded'),
    ).toBe('true')
  })

  it.each([5, 3])('hides the toggle with %i or fewer records', async (count) => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, count))

    render(<ActivityPage />)
    await screen.findByText(`EVENT_${count - 1}`)

    expect(listItemOrder()).toHaveLength(count)
    expect(screen.queryByRole('button', { name: /see more/i })).toBeNull()
    expect(screen.queryByRole('button', { name: /show less/i })).toBeNull()
  })

  it('shows all loaded records on See more and restores five on Show less', async () => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 25))

    render(<ActivityPage />)
    await screen.findByText('EVENT_4')

    expand()
    expect(listItemOrder()).toHaveLength(25)
    expect(screen.getByText('EVENT_24')).toBeDefined()
    expect(screen.getByRole('button', { name: 'Show less' })).toBeDefined()
    // Expansion is local state: it never re-fetches the feed.
    expect(mockedListAuditEvents).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole('button', { name: 'Show less' }))
    expect(listItemOrder()).toHaveLength(5)
    expect(screen.queryByText('EVENT_5')).toBeNull()
    expect(screen.getByRole('button', { name: 'See more' })).toBeDefined()
    expect(mockedListAuditEvents).toHaveBeenCalledTimes(1)
  })
})

describe('ActivityPage pagination', () => {
  it('appends the next server page in order without duplicating events', async () => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 25))
    mockedListAuditEvents.mockResolvedValueOnce(makePage(25, 25))

    render(<ActivityPage />)
    await screen.findByText('EVENT_4')
    expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull()

    expand()
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await screen.findByText('EVENT_49')

    expect(mockedListAuditEvents).toHaveBeenCalledTimes(2)
    expect(mockedListAuditEvents).toHaveBeenNthCalledWith(
      2,
      { page: 1, size: 25 },
    )
    const order = listItemOrder()
    expect(order).toHaveLength(50)
    expect(order[0]).toContain('EVENT_0')
    expect(order[25]).toContain('EVENT_25')
    expect(order[49]).toContain('EVENT_49')
    expect(screen.getByRole('button', { name: 'Load more' })).toBeDefined()
    expect(screen.getByRole('button', { name: 'Show less' })).toBeDefined()
  })

  it('hides Load more when the first page is short', async () => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 3))

    render(<ActivityPage />)
    await screen.findByText('EVENT_2')

    expect(
      screen.queryByRole('button', { name: /load more/i }),
    ).toBeNull()
  })

  it('hides Load more when the appended page is short', async () => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 25))
    mockedListAuditEvents.mockResolvedValueOnce(makePage(25, 7))

    render(<ActivityPage />)
    await screen.findByText('EVENT_4')

    expand()
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await screen.findByText('EVENT_31')

    expect(listItemOrder()).toHaveLength(32)
    await waitFor(() => {
      expect(
        screen.queryByRole('button', { name: /load more/i }),
      ).toBeNull()
    })
    expect(screen.getByRole('button', { name: 'Show less' })).toBeDefined()
  })

  it('disables Load more while loading and ignores duplicate clicks', async () => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 25))
    let resolvePage1!: (events: AuditEvent[]) => void
    mockedListAuditEvents.mockImplementationOnce(
      () =>
        new Promise<AuditEvent[]>((resolve) => {
          resolvePage1 = resolve
        }),
    )

    render(<ActivityPage />)
    await screen.findByText('EVENT_4')

    expand()
    const loadMore = screen.getByRole('button', { name: 'Load more' })
    fireEvent.click(loadMore)
    fireEvent.click(loadMore)
    fireEvent.click(loadMore)

    expect(mockedListAuditEvents).toHaveBeenCalledTimes(2)
    expect(
      screen.getByRole('button', { name: /loading more/i }),
    ).toHaveProperty('disabled', true)

    resolvePage1(makePage(25, 25))
    await screen.findByText('EVENT_49')
    expect(listItemOrder()).toHaveLength(50)
    expect(mockedListAuditEvents).toHaveBeenCalledTimes(2)
  })

  it('preserves loaded events on next-page failure and retries the same page', async () => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 25))
    mockedListAuditEvents.mockRejectedValueOnce(new Error('boom'))

    render(<ActivityPage />)
    await screen.findByText('EVENT_4')

    expand()
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await screen.findByRole('alert')

    expect(screen.getByText('EVENT_0')).toBeDefined()
    expect(screen.getByText('EVENT_24')).toBeDefined()
    expect(screen.getByText('boom')).toBeDefined()
    expect(listItemOrder()).toHaveLength(25)
    expect(screen.getByRole('button', { name: 'Show less' })).toBeDefined()

    mockedListAuditEvents.mockResolvedValueOnce(makePage(25, 25))
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await screen.findByText('EVENT_49')

    expect(mockedListAuditEvents).toHaveBeenCalledTimes(3)
    expect(mockedListAuditEvents).toHaveBeenNthCalledWith(
      3,
      { page: 1, size: 25 },
    )
    const order = listItemOrder()
    expect(order).toHaveLength(50)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('keeps the initial error and retry behavior when the first page fails', async () => {
    mockedListAuditEvents.mockRejectedValueOnce(new Error('first page down'))

    render(<ActivityPage />)
    await screen.findByText('first page down')

    expect(screen.queryByRole('list')).toBeNull()

    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 2))
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    await screen.findByText('EVENT_1')
    expect(listItemOrder()).toHaveLength(2)
  })

  it('refresh reloads page 0 and returns the feed to five records', async () => {
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 25))
    mockedListAuditEvents.mockResolvedValueOnce(makePage(25, 25))
    mockedListAuditEvents.mockResolvedValueOnce(makePage(0, 25))

    render(<ActivityPage />)
    await screen.findByText('EVENT_4')

    expand()
    fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
    await screen.findByText('EVENT_49')
    expect(listItemOrder()).toHaveLength(50)

    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))
    await waitFor(() => expect(listItemOrder()).toHaveLength(5))

    expect(mockedListAuditEvents).toHaveBeenCalledTimes(3)
    expect(mockedListAuditEvents).toHaveBeenNthCalledWith(
      3,
      { page: 0, size: 25 },
      expect.anything(),
    )
    expect(screen.getByText('EVENT_0')).toBeDefined()
    expect(screen.queryByText('EVENT_5')).toBeNull()
    expect(screen.getByRole('button', { name: 'See more' })).toBeDefined()
  })
})
