// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { PolicyOverview } from '../../api/types'
import { MonitoringStatus } from './MonitoringStatus'
import type { PolicyOverviewState } from '../../hooks/usePolicyOverview'

function overview(
  overrides: Partial<PolicyOverview> = {},
): PolicyOverview {
  return {
    policyId: 'p-1',
    name: 'Policy One',
    url: 'https://example.com/privacy',
    status: 'ACTIVE',
    createdAt: '2026-11-01T10:00:00Z',
    updatedAt: '2026-11-01T10:00:00Z',
    nextCheckAt: null,
    latestVersion: null,
    latestCheck: null,
    latestImpact: null,
    ...overrides,
  }
}

function state(
  partial: Partial<PolicyOverviewState>,
): PolicyOverviewState {
  return {
    status: 'ready',
    overview: overview(),
    errorMessage: null,
    ...partial,
  }
}

afterEach(() => {
  cleanup()
})

describe('MonitoringStatus', () => {
  it('renders the recorded badge and sentence for a ready overview', () => {
    render(
      <MonitoringStatus
        state={state({ overview: overview({ latestCheck: null }) })}
      />,
    )
    expect(screen.getByText('Needs baseline')).toBeTruthy()
    expect(
      screen.getByText(/no check has run yet/),
    ).toBeTruthy()
  })

  it('keeps the danger styling on a failed last check', () => {
    render(
      <MonitoringStatus
        state={state({
          overview: overview({
            latestCheck: {
              id: 'c-1',
              trigger: 'MANUAL',
              attemptNumber: 1,
              status: 'FAILED',
              failureKind: 'FETCH_FAILED',
              httpStatus: null,
              bytesFetched: null,
              durationMs: null,
              startedAt: '2026-11-01T10:00:00Z',
              completedAt: null,
            },
          }),
        })}
      />,
    )
    expect(screen.getByText('Check failed')).toBeTruthy()
  })

  it('renders an honest placeholder while loading', () => {
    render(<MonitoringStatus state={state({ status: 'loading' })} />)
    expect(
      screen.getByRole('status', { name: 'Checking monitoring status' }),
    ).toBeTruthy()
  })

  it('never invents a status when the overview is unavailable', () => {
    render(<MonitoringStatus state={state({ status: 'error' })} />)
    expect(
      screen.getByText('Monitoring status unavailable right now.'),
    ).toBeTruthy()
  })

  it('renders nothing without a state at all', () => {
    const { container } = render(<MonitoringStatus state={undefined} />)
    expect(container.childElementCount).toBe(0)
  })
})
