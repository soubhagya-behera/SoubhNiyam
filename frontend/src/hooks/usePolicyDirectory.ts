import { useMemo } from 'react'
import { listPolicies } from '../api/policies'
import type { Policy } from '../api/types'
import { useAsyncData, type AsyncState } from './useAsyncData'

/**
 * Shared policy directory.
 *
 * The backend's notification, assessment, and recommendation payloads
 * identify the affected policy by id only; the human-readable name
 * lives on the policy rows. One `GET /api/v1/policies` fetch (the same
 * first page the policy list uses) is mapped into an id → policy
 * record so every view can show the real policy name without
 * inventing one. A policy missing from the directory — never owned by
 * this user, beyond the first page, or while the directory is still
 * loading — resolves to a neutral fallback instead of a raw UUID.
 */

export type PolicyDirectory = Record<string, Policy>

/** First page of the policy list; IDs beyond it resolve to the fallback. */
export const POLICY_DIRECTORY_PAGE_SIZE = 50

/** Neutral display name when no directory entry matches the id. */
export const POLICY_NAME_FALLBACK = 'Unknown policy'

export function toPolicyDirectory(
  policies: Policy[] | null | undefined,
): PolicyDirectory {
  const directory: PolicyDirectory = {}
  if (!policies) return directory
  for (const policy of policies) {
    directory[policy.id] = policy
  }
  return directory
}

export interface ResolvedPolicyName {
  name: string
  /** False when the name comes from the fallback, so the caller can
   * avoid linking to a policy that may not exist. */
  known: boolean
}

export function policyNameOf(
  directory: PolicyDirectory | null | undefined,
  policyId: string | null | undefined,
  fallback: string = POLICY_NAME_FALLBACK,
): ResolvedPolicyName {
  if (!policyId) return { name: fallback, known: false }
  const entry = directory ? directory[policyId] : undefined
  return entry ? { name: entry.name, known: true } : { name: fallback, known: false }
}

export interface PolicyDirectoryState {
  directory: PolicyDirectory
  status: AsyncState<Policy[]>['status']
  isInitialLoading: boolean
  errorMessage: string | null
  reload(): void
}

export function usePolicyDirectory(enabled = true): PolicyDirectoryState {
  const policies = useAsyncData<Policy[]>(
    (signal) => listPolicies({ page: 0, size: POLICY_DIRECTORY_PAGE_SIZE }, signal),
    () => false,
    { enabled },
  )
  const directory = useMemo(() => toPolicyDirectory(policies.data), [policies.data])
  return {
    directory,
    status: policies.status,
    isInitialLoading: policies.isInitialLoading,
    errorMessage: policies.errorMessage,
    reload: policies.reload,
  }
}
