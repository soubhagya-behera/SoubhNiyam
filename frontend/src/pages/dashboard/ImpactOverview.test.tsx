// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import type { ImpactSummary } from '../../api/types'
import { ImpactOverview, bandCountOf } from './ImpactOverview'
import type { AsyncState } from '../../hooks/useAsyncData'

afterEach(() => {
  cleanup()
})

function state<T>(data: T | null, extra: Partial<AsyncState<T>> = {}): AsyncState<T> {
  return {
    status: 'success',
    data,
    errorMessage: null,
    isInitialLoading: false,
    isEmpty: false,
    reload: () => {},
    ...extra,
  } as AsyncState<T>
}

function summary(overrides: Partial<ImpactSummary> = {}): ImpactSummary {
  return {
    totalAssessments: 6,
    assessmentsByBand: [
      { band: 'HIGH', count: 4 },
      { band: 'CRITICAL', count: 2 },
    ],
    maxAggregateScore: 84,
    actionableRecommendations: 2,
    latest: null,
    ...overrides,
  }
}

describe('bandCountOf', () => {
  it('counts listed bands and reports absent bands as zero', () => {
    const data = summary()
    expect(bandCountOf(data, 'CRITICAL')).toBe(2)
    expect(bandCountOf(data, 'HIGH')).toBe(4)
    expect(bandCountOf(data, 'MEDIUM')).toBe(0)
    expect(bandCountOf(null, 'HIGH')).toBe(0)
  })
})

describe('ImpactOverview', () => {
  it('renders all five severity counts from the API', () => {
    render(
      <ImpactOverview
        policies={state([])}
        summary={state(summary())}
      />,
    )

    expect(screen.getByText('Assessments by severity')).toBeTruthy()
    const dds = screen.getAllByRole('definition')
    expect(dds).toHaveLength(5)
    expect(dds.map((dd) => dd.textContent)).toEqual(['2', '4', '0', '0', '0'])
  })

  it('replaces the counts with an honest note when nothing has been assessed', () => {
    render(
      <ImpactOverview
        policies={state([])}
        summary={state(summary({ totalAssessments: 0, assessmentsByBand: [] }))}
      />,
    )

    expect(screen.getByText(/No assessments yet/)).toBeTruthy()
    expect(screen.queryByText('Assessments by severity')).toBeNull()
  })
})
