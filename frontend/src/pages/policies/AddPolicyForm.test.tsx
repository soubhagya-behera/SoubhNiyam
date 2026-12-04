// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Policy, PolicyCheckResult } from '../../api/types'
import { createPolicy, runPolicyCheck } from '../../api/policies'
import { AddPolicyForm } from './AddPolicyForm'

vi.mock('../../api/policies', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/policies')>()
  return {
    ...actual,
    createPolicy: vi.fn(),
    runPolicyCheck: vi.fn(),
  }
})

const mockedCreate = vi.mocked(createPolicy)
const mockedCheck = vi.mocked(runPolicyCheck)

function createdPolicy(): Policy {
  return {
    id: 'p-1',
    name: 'Acme Privacy Policy',
    url: 'https://acme.example/privacy',
    status: 'ACTIVE',
    createdAt: '2026-11-04T10:00:00Z',
    updatedAt: '2026-11-04T10:00:00Z',
  }
}

function checkResult(overrides: Partial<PolicyCheckResult> = {}): PolicyCheckResult {
  return {
    policyId: 'p-1',
    outcome: 'FIRST_VERSION',
    versionNumber: 1,
    contentHash: 'hash-1',
    changeCount: 0,
    attemptStatus: 'SUCCESS',
    ...overrides,
  }
}

function fillFields() {
  const name = screen.getByLabelText('Policy name')
  const url = screen.getByLabelText('Policy URL')
  fireEvent.change(name, { target: { value: 'Acme Privacy Policy' } })
  fireEvent.change(url, { target: { value: 'https://acme.example/privacy' } })
}

function submit() {
  fireEvent.click(screen.getByRole('button', { name: 'Add policy' }))
}

beforeEach(() => {
  mockedCreate.mockReset()
  mockedCheck.mockReset()
})

afterEach(() => {
  cleanup()
})

function renderForm(
  onCreated: ReturnType<typeof vi.fn<(policy: Policy) => void>>,
) {
  return render(
    <MemoryRouter>
      <AddPolicyForm onCreated={onCreated} />
    </MemoryRouter>,
  )
}

describe('AddPolicyForm successful create and baseline', () => {
  it('creates the policy, runs the initial check once, and keeps a persistent result', async () => {
    const onCreated = vi.fn<(policy: Policy) => void>()
    mockedCreate.mockResolvedValueOnce(createdPolicy())
    mockedCheck.mockResolvedValueOnce(checkResult())

    renderForm(onCreated)
    fillFields()
    submit()

    // Exactly one create, one baseline request for the created policy.
    await waitFor(() => expect(mockedCheck).toHaveBeenCalledTimes(1))
    expect(mockedCheck).toHaveBeenCalledWith('p-1')
    expect(mockedCreate).toHaveBeenCalledTimes(1)
    expect(mockedCreate).toHaveBeenCalledWith({
      name: 'Acme Privacy Policy',
      url: 'https://acme.example/privacy',
    })

    expect(onCreated).toHaveBeenCalledTimes(1)
    expect(onCreated).toHaveBeenCalledWith(createdPolicy())

    await screen.findByRole('status')
    expect(
      screen.getByText("We'll compare future versions against this."),
    ).toBeTruthy()
    expect(screen.getByText(/First version saved/)).toBeTruthy()

    const openPolicy = screen.getByRole('link', { name: 'Open policy' })
    expect(openPolicy.getAttribute('href')).toBe('/app/policies/p-1')
    expect(
      screen.getByRole('button', { name: 'Add another' }),
    ).toBeTruthy()
    // The form is never silently closed: inputs stay present for reuse.
    expect(screen.getByLabelText('Policy name')).toBeTruthy()
  })

  it('blocks duplicate submissions and duplicate baseline requests while the baseline runs', async () => {
    const onCreated = vi.fn<(policy: Policy) => void>()
    mockedCreate.mockResolvedValueOnce(createdPolicy())
    let resolveCheck!: (result: PolicyCheckResult) => void
    mockedCheck.mockImplementationOnce(
      () =>
        new Promise<PolicyCheckResult>((resolve) => {
          resolveCheck = resolve
        }),
    )

    renderForm(onCreated)
    fillFields()

    // A submit fires the create; a second submit during the baseline
    // (its loading window) must not re-enter the flow.
    submit()
    await screen.findByRole('status')

    const busySubmit = screen.getByRole('button', {
      name: 'Saving baseline…',
    }) as HTMLButtonElement
    expect(busySubmit.disabled).toBe(true)
    fireEvent.click(busySubmit)

    resolveCheck(checkResult())
    await screen.findByRole('status')

    expect(mockedCreate).toHaveBeenCalledTimes(1)
    expect(mockedCheck).toHaveBeenCalledTimes(1)
  })
})

describe('AddPolicyForm failures', () => {
  it('surfaces a create failure and never runs the baseline', async () => {
    const onCreated = vi.fn<(policy: Policy) => void>()
    mockedCreate.mockRejectedValueOnce(new Error('Policy URL must be https'))

    renderForm(onCreated)
    fillFields()
    submit()

    await screen.findByRole('alert')
    expect(screen.getByText('Policy URL must be https')).toBeTruthy()
    expect(mockedCheck).not.toHaveBeenCalled()
    expect(onCreated).not.toHaveBeenCalled()
  })

  it('keeps the created policy on baseline failure, offers Retry, and re-runs only the check', async () => {
    const onCreated = vi.fn<(policy: Policy) => void>()
    mockedCreate.mockResolvedValueOnce(createdPolicy())
    mockedCheck.mockRejectedValueOnce(
      new Error('The policy page could not be fetched'),
    )

    renderForm(onCreated)
    fillFields()
    submit()

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('The policy page could not be fetched')
    expect(onCreated).toHaveBeenCalledTimes(1)

    // Retry re-runs the check for the same policy; the policy is not
    // re-created.
    mockedCheck.mockResolvedValueOnce(checkResult())
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))

    await screen.findByRole('status')
    expect(mockedCreate).toHaveBeenCalledTimes(1)
    expect(mockedCheck).toHaveBeenCalledTimes(2)
    expect(mockedCheck).toHaveBeenLastCalledWith('p-1')
    expect(
      screen.getByText("We'll compare future versions against this."),
    ).toBeTruthy()
  })

  it('ignores retry clicks while a retry is already running', async () => {
    const onCreated = vi.fn<(policy: Policy) => void>()
    mockedCreate.mockResolvedValueOnce(createdPolicy())
    mockedCheck.mockRejectedValueOnce(new Error('Temporary failure'))

    renderForm(onCreated)
    fillFields()
    submit()
    await screen.findByRole('alert')

    let resolveRetry!: (result: PolicyCheckResult) => void
    mockedCheck.mockImplementationOnce(
      () =>
        new Promise<PolicyCheckResult>((resolve) => {
          resolveRetry = resolve
        }),
    )

    // First click starts the retry; the button is then replaced by the
    // running status, so a second click has no target and no effect.
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
    fireEvent.click(screen.getByRole('status'))

    resolveRetry(checkResult())
    await screen.findByRole('status')

    expect(mockedCheck).toHaveBeenCalledTimes(2)
    expect(mockedCreate).toHaveBeenCalledTimes(1)
  })
})
