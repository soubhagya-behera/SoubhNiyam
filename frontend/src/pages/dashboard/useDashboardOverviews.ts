import { useCallback, useEffect, useState } from 'react'
import { getPolicyOverview } from '../../api/policies'
import type { PolicyOverview } from '../../api/types'

/**
 * Dashboard-scoped monitoring overviews.
 *
 * The backend only exposes a policy's monitoring truth through its overview
 * endpoint, so the attention panel fetches one per listed policy concurrently.
 * A failing policy never blanks the others, and loading/error entries never
 * count as "needs attention" — absence of data is not a claim.
 */
export type DashboardOverviewStatus = 'loading' | 'ready' | 'error'

export interface DashboardOverviewState {
  status: DashboardOverviewStatus
  overview: PolicyOverview | null
}

export interface DashboardOverviewMap {
  map: Record<string, DashboardOverviewState>
  isLoading: boolean
  reload(): void
}

const LOADING: DashboardOverviewState = { status: 'loading', overview: null }

export function useDashboardOverviews(policyIds: string[]): DashboardOverviewMap {
  const key = policyIds.join('|')
  const [map, setMap] = useState<Record<string, DashboardOverviewState>>({})
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    if (!key) {
      setMap({})
      return
    }
    const ids = key.split('|')
    const controller = new AbortController()
    let cancelled = false
    setMap(Object.fromEntries(ids.map((id) => [id, LOADING])))

    void (async () => {
      const results = await Promise.allSettled(
        ids.map((id) => getPolicyOverview(id, controller.signal)),
      )
      if (cancelled) return
      setMap((previous) => {
        const next = { ...previous }
        for (let index = 0; index < results.length; index += 1) {
          const result = results[index]
          const id = ids[index]
          if (!result || id === undefined) continue
          if (result.status === 'fulfilled') {
            next[id] = { status: 'ready', overview: result.value }
          } else if (
            !(result.reason instanceof DOMException && result.reason.name === 'AbortError')
          ) {
            next[id] = { status: 'error', overview: null }
          }
        }
        return next
      })
    })()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [key, nonce])

  const reload = useCallback(() => setNonce((value) => value + 1), [])
  const isLoading = Object.keys(map).length > 0 &&
    Object.values(map).every((entry) => entry.status === 'loading')

  return { map, isLoading, reload }
}

/**
 * The honest reason a policy needs attention, derived only from recorded
 * overview facts: a missing baseline or a failed last check.
 */
export function attentionReason(overview: PolicyOverview | null): string | null {
  if (!overview || overview.status !== 'ACTIVE') return null
  const check = overview.latestCheck
  if (!check) {
    return 'No baseline recorded yet. Run the first check to start tracking changes.'
  }
  if (check.status === 'FAILED') return 'The last check failed. Retry it from the policy page.'
  return null
}
