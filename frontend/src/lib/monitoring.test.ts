import { describe, expect, it } from 'vitest'
import type { PolicyCheckHistoryEntry, PolicyOverview } from '../api/types'
import {
  monitoringNeedsAttention,
  monitoringState,
} from './monitoring'

function overview(
  overrides: Partial<
    Pick<PolicyOverview, 'status' | 'latestCheck'>
  > = {},
): Pick<PolicyOverview, 'status' | 'latestCheck'> {
  return { status: 'ACTIVE', latestCheck: null, ...overrides }
}

function check(
  overrides: Partial<PolicyCheckHistoryEntry> = {},
): PolicyCheckHistoryEntry {
  return {
    id: 'check-1',
    trigger: 'MANUAL',
    attemptNumber: 1,
    status: 'SUCCESS',
    failureKind: null,
    httpStatus: 200,
    bytesFetched: 1024,
    durationMs: 120,
    errorMessage: null,
    startedAt: '2026-11-01T10:00:00Z',
    completedAt: '2026-11-01T10:00:01Z',
    ...overrides,
  }
}

describe('monitoringState', () => {
  it('keeps the pinned badge language for every recorded state', () => {
    expect(monitoringState(overview({ status: 'ARCHIVED' }))?.chipLabel).toBe(
      'Paused',
    )
    expect(monitoringState(overview())?.chipLabel).toBe('Needs baseline')
    expect(
      monitoringState(overview({ latestCheck: check({ status: 'FAILED' }) }))
        ?.chipLabel,
    ).toBe('Check failed')
    expect(
      monitoringState(
        overview({ latestCheck: check({ status: 'IN_PROGRESS' }) }),
      )?.chipLabel,
    ).toBe('Checking')
    expect(
      monitoringState(
        overview({ latestCheck: check({ status: 'SKIPPED_UNCHANGED' }) }),
      )?.chipLabel,
    ).toBe('No changes')
    expect(monitoringState(overview({ latestCheck: check() }))?.chipLabel).toBe(
      'Watching changed content',
    )
    expect(monitoringState(null)).toBeNull()
  })

  it('ranks failed checks as the most urgent situation', () => {
    const failed = monitoringState(
      overview({ latestCheck: check({ status: 'FAILED' }) }),
    )
    const baseline = monitoringState(overview())
    const watching = monitoringState(overview({ latestCheck: check() }))
    const archived = monitoringState(overview({ status: 'ARCHIVED' }))

    expect(failed && failed.urgency < (baseline?.urgency ?? Infinity)).toBe(
      true,
    )
    expect(baseline && baseline.urgency < (watching?.urgency ?? Infinity)).toBe(
      true,
    )
    expect(watching && watching.urgency < (archived?.urgency ?? Infinity)).toBe(
      true,
    )
  })

  it('offers a concrete next action only where one exists', () => {
    expect(monitoringState(overview())?.nextAction?.label).toBe(
      'Run the first check',
    )
    expect(
      monitoringState(overview({ latestCheck: check({ status: 'FAILED' }) }))
        ?.nextAction?.label,
    ).toBe('Retry the check')
    expect(
      monitoringState(overview({ latestCheck: check() }))?.nextAction,
    ).toBeUndefined()
    expect(
      monitoringState(overview({ status: 'ARCHIVED' }))?.nextAction,
    ).toBeUndefined()
  })
})

describe('monitoringNeedsAttention', () => {
  it('flags failed checks and missing baselines, nothing else', () => {
    expect(
      monitoringNeedsAttention(
        monitoringState(overview({ latestCheck: check({ status: 'FAILED' }) })),
      ),
    ).toBe(true)
    expect(monitoringNeedsAttention(monitoringState(overview()))).toBe(true)
    expect(
      monitoringNeedsAttention(monitoringState(overview({ latestCheck: check() }))),
    ).toBe(false)
    expect(
      monitoringNeedsAttention(
        monitoringState(overview({ status: 'ARCHIVED' })),
      ),
    ).toBe(false)
    expect(monitoringNeedsAttention(null)).toBe(false)
  })
})
