import { useCallback, useEffect, useRef, useState } from 'react'
import { getPolicyOverview } from '../api/policies'
import { toErrorMessage } from '../api/errors'
import type { PolicyOverview } from '../api/types'

/**
 * Per-policy overview states, fetched one request per policy.
 *
 * The backend exposes the monitoring truth (baseline, latest check,
 * next check, latest impact) only through the per-policy overview
 * endpoint, so list views that want to show it must issue one request
 * per row. This hook runs them concurrently with `allSettled` — one
 * failing policy never blanks the others — and aborts every in-flight
 * request when the id set changes or the component unmounts.
 *
 * It is deliberately keyed on the *joined* id list, so a parent that
 * re-renders with a freshly-arrayed-but-equal list does not refetch.
 */
export type PolicyOverviewStatus = 'loading' | 'ready' | 'error'

export interface PolicyOverviewState {
  status: PolicyOverviewStatus
  overview: PolicyOverview | null
  errorMessage: string | null
}

export interface PolicyOverviewMap {
  map: Record<string, PolicyOverviewState>
  /** True while every entry is still in its first fetch. */
  isLoading: boolean
  reload(): void
}

const LOADING: PolicyOverviewState = {
  status: 'loading',
  overview: null,
  errorMessage: null,
}

export function usePolicyOverviewMap(policyIds: string[]): PolicyOverviewMap {
  const key = policyIds.join('|')
  const idsRef = useRef(policyIds)
  idsRef.current = policyIds

  const [map, setMap] = useState<Record<string, PolicyOverviewState>>({})
  const [reloadNonce, setReloadNonce] = useState(0)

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
        ids.map(async (id) => ({
          id,
          overview: await getPolicyOverview(id, controller.signal),
        })),
      )
      if (cancelled) return

      setMap((previous) => {
        const next = { ...previous }
        for (let index = 0; index < results.length; index += 1) {
          const result = results[index]
          const id = ids[index]
          if (!result || id === undefined) continue
          if (result.status === 'fulfilled') {
            next[id] = {
              status: 'ready',
              overview: result.value.overview,
              errorMessage: null,
            }
          } else {
            const error = result.reason
            // An aborted request is a cancellation, not a failure.
            if (error instanceof DOMException && error.name === 'AbortError') {
              continue
            }
            next[id] = {
              status: 'error',
              overview: null,
              errorMessage: toErrorMessage(error),
            }
          }
        }
        return next
      })
    })()

    return () => {
      cancelled = true
      controller.abort()
    }
  }, [key, reloadNonce])

  const reload = useCallback(() => {
    setReloadNonce((value) => value + 1)
  }, [])

  const isLoading =
    Object.keys(map).length > 0 &&
    Object.values(map).every((entry) => entry.status === 'loading')

  return { map, isLoading, reload }
}

/**
 * Whether one overview map entry is worth an attention count: a ready
 * entry whose monitoring view needs action. Loading and error entries
 * never count — absence of data is not a claim about the policy.
 */
export function overviewStateNeedsAttention(
  state: PolicyOverviewState | undefined,
  needsAttention: (overview: PolicyOverview) => boolean,
): boolean {
  return (
    state !== undefined &&
    state.status === 'ready' &&
    state.overview !== null &&
    needsAttention(state.overview)
  )
}
