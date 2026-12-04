// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Policy, PolicyOverview } from '../../api/types'
import { listPolicies, getPolicyOverview } from '../../api/policies'
import { PoliciesPage } from './PoliciesPage'

/** Displays the router's current query string, so param changes are assertable. */
function CurrentSearch() {
  const { search } = useLocation()
  return <p data-testid="router-search">{search}</p>
}

vi.mock('../../api/policies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/policies')>()
  return {
    ...actual,
    listPolicies: vi.fn(),
    getPolicyOverview: vi.fn(),
  }
})

const mockedListPolicies = vi.mocked(listPolicies)
const mockedGetPolicyOverview = vi.mocked(getPolicyOverview)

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

function policyWith(id: string): Policy {
  return {
    id,
    name: `Policy ${id}`,
    url: `https://example.com/${id}`,
    status: 'ACTIVE',
    createdAt: '2026-11-04T10:00:00Z',
    updatedAt: '2026-11-04T10:00:00Z',
  }
}

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/app/policies"
          element={
            <>
              <PoliciesPage />
              <CurrentSearch />
            </>
          }
        />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  mockedListPolicies.mockReset()
  mockedGetPolicyOverview.mockReset()
  mockedListPolicies.mockResolvedValue([policyWith('p-1')])
  mockedGetPolicyOverview.mockImplementation((policyId) =>
    Promise.resolve(overviewFor(policyWith(policyId))),
  )
})

afterEach(() => {
  cleanup()
})

describe('PoliciesPage add-form query param', () => {
  it('opens the add form directly for /app/policies?add=1', async () => {
    renderAt('/app/policies?add=1')

    await screen.findAllByText('Policy p-1')

    expect(screen.getByRole('heading', { name: 'Add a policy' })).toBeTruthy()
    expect(screen.getByLabelText('Policy name')).toBeTruthy()
    expect(screen.getByLabelText('Policy URL')).toBeTruthy()
  })

  it('keeps the form closed without the query param', async () => {
    renderAt('/app/policies')

    await screen.findAllByText('Policy p-1')

    expect(screen.queryByRole('heading', { name: 'Add a policy' })).toBeNull()
    expect(screen.queryByLabelText('Policy name')).toBeNull()
  })

  it('opens the form from the header CTA and closes it again', async () => {
    renderAt('/app/policies')

    await screen.findAllByText('Policy p-1')

    fireEvent.click(screen.getByRole('button', { name: 'Add Policy' }))
    expect(screen.getByRole('heading', { name: 'Add a policy' })).toBeTruthy()

    fireEvent.click(screen.getByRole('button', { name: 'Close form' }))
    expect(screen.queryByRole('heading', { name: 'Add a policy' })).toBeNull()
  })

  it('clears the query param when the form is closed', async () => {
    renderAt('/app/policies?add=1')

    await screen.findAllByText('Policy p-1')
    expect(screen.getByTestId('router-search').textContent).toBe('?add=1')

    fireEvent.click(screen.getByRole('button', { name: 'Close form' }))

    expect(screen.queryByRole('heading', { name: 'Add a policy' })).toBeNull()
    expect(screen.getByTestId('router-search').textContent).toBe('')
  })

  it('reopens the form from the empty-state CTA', async () => {
    mockedListPolicies.mockResolvedValueOnce([])

    renderAt('/app/policies')

    const addFirst = await screen.findByRole('button', {
      name: 'Add your first policy',
    })
    fireEvent.click(addFirst)

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Add a policy' })).toBeTruthy(),
    )
  })
})
