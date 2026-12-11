// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Policy } from '../api/types'
import { listPolicies } from '../api/policies'
import {
  POLICY_NAME_FALLBACK,
  policyNameOf,
  toPolicyDirectory,
  usePolicyDirectory,
} from './usePolicyDirectory'

vi.mock('../api/policies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/policies')>()
  return {
    ...actual,
    listPolicies: vi.fn(),
  }
})

const mockedListPolicies = vi.mocked(listPolicies)

function policyWith(id: string): Policy {
  return {
    id,
    name: `Policy ${id}`,
    url: `https://example.com/${id}`,
    status: 'ACTIVE',
    createdAt: '2026-10-07T10:00:00Z',
    updatedAt: '2026-10-07T10:00:00Z',
  }
}

beforeEach(() => {
  mockedListPolicies.mockReset()
})

afterEach(() => {
  cleanup()
})

describe('toPolicyDirectory', () => {
  it('indexes policies by id', () => {
    const directory = toPolicyDirectory([policyWith('p-1'), policyWith('p-2')])
    expect(directory['p-1']).toEqual(policyWith('p-1'))
    expect(directory['p-2']).toEqual(policyWith('p-2'))
  })

  it('tolerates missing data', () => {
    expect(toPolicyDirectory(null)).toEqual({})
    expect(toPolicyDirectory(undefined)).toEqual({})
  })
})

describe('policyNameOf', () => {
  it('resolves a known policy name', () => {
    const resolved = policyNameOf(
      toPolicyDirectory([policyWith('p-1')]),
      'p-1',
    )
    expect(resolved.name).toBe('Policy p-1')
    expect(resolved.known).toBe(true)
  })

  it('falls back neutrally for an unknown id', () => {
    const resolved = policyNameOf(toPolicyDirectory([policyWith('p-1')]), 'p-9')
    expect(resolved.name).toBe(POLICY_NAME_FALLBACK)
    expect(resolved.known).toBe(false)
  })

  it('handles an empty directory and missing ids', () => {
    expect(policyNameOf({}, 'p-1').known).toBe(false)
    expect(policyNameOf(null, 'p-1').known).toBe(false)
    expect(policyNameOf(toPolicyDirectory([policyWith('p-1')]), null).known).toBe(
      false,
    )
  })
})

describe('usePolicyDirectory', () => {
  it('fetches the policy list once and exposes it as a directory', async () => {
    mockedListPolicies.mockResolvedValueOnce([policyWith('p-1'), policyWith('p-2')])

    const { result } = renderHook(() => usePolicyDirectory())

    expect(result.current.isInitialLoading).toBe(true)

    // Wait for the state to be applied, not just for the fetch to start.
    await waitFor(() =>
      expect(result.current.directory['p-1']).toEqual(policyWith('p-1')),
    )
    expect(result.current.directory['p-2']).toEqual(policyWith('p-2'))
    expect(result.current.status).toBe('success')
    expect(result.current.isInitialLoading).toBe(false)
    expect(mockedListPolicies).toHaveBeenCalledWith(
      { page: 0, size: 50 },
      expect.anything(),
    )
  })

  it('reports load failures without breaking the directory', async () => {
    mockedListPolicies.mockRejectedValueOnce(new Error('down'))

    const { result } = renderHook(() => usePolicyDirectory())

    await waitFor(() => expect(result.current.status).toBe('error'))
    expect(result.current.directory).toEqual({})
    // The hook surfaces the failure message verbatim for callers that
    // choose to display it.
    expect(result.current.errorMessage).toBe('down')
  })
})
