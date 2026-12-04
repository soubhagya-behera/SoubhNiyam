import { useState } from 'react'
import type { FormEvent } from 'react'
import { CircleCheck, CircleAlert } from 'lucide-react'
import { isApiError, toErrorMessage } from '../../api/errors'
import { createPolicy, runPolicyCheck } from '../../api/policies'
import { Button, LinkButton } from '../../components/ui/Button'
import { Field } from '../../components/ui/Field'
import { policyDetailPath } from '../../app/routes'
import { cn } from '../../lib/cn'
import type { Policy } from '../../api/types'
import './policies.css'

/**
 * Add-policy form with the existing create → baseline contract:
 *
 * - create fails -> alert, no check, nothing created;
 * - check succeeds -> persistent confirmation with a link to the policy;
 * - check fails -> the created policy is kept and Retry re-runs only the
 *   check for that same policy, never a second create.
 *
 * While either step runs the submit is disabled and named for the work in
 * progress, so duplicate submissions and duplicate baseline calls are
 * impossible.
 */
type Phase =
  | 'idle'
  | 'creating'
  | 'baseline'
  | 'success'
  | 'createError'
  | 'baselineError'

export function AddPolicyForm({
  onCreated,
}: {
  onCreated(policy: Policy): void
}) {
  const [name, setName] = useState('')
  const [url, setUrl] = useState('')
  const [phase, setPhase] = useState<Phase>('idle')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [created, setCreated] = useState<Policy | null>(null)

  const isBusy = phase === 'creating' || phase === 'baseline'
  const showBusyStatus = isBusy
  const showResult = phase === 'success' && created !== null
  const showError = phase === 'createError' || phase === 'baselineError'

  async function runBaseline(policy: Policy): Promise<void> {
    setPhase('baseline')
    setErrorMessage(null)
    try {
      await runPolicyCheck(policy.id)
      setCreated(policy)
      setPhase('success')
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
      setCreated(policy)
      setPhase('baselineError')
    }
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isBusy || phase === 'success') return
    setFieldErrors({})
    setPhase('creating')

    try {
      const policy = await createPolicy({ name: name.trim(), url: url.trim() })
      onCreated(policy)
      setCreated(policy)
      await runBaseline(policy)
    } catch (error) {
      if (isApiError(error)) setFieldErrors(error.fieldErrors)
      setErrorMessage(toErrorMessage(error))
      setPhase('createError')
    }
  }

  async function retryBaseline(): Promise<void> {
    if (created === null || isBusy) return
    await runBaseline(created)
  }

  function resetForAnother(): void {
    setName('')
    setUrl('')
    setCreated(null)
    setErrorMessage(null)
    setFieldErrors({})
    setPhase('idle')
  }

  return (
    <form onSubmit={(event) => void onSubmit(event)} noValidate>
      <div className="pol-form-grid">
        <Field
          label="Policy name"
          name="name"
          required
          maxLength={255}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="e.g. Acceptable Use Policy"
          errorMessage={fieldErrors['name']}
          className="pol-input"
        />
        <Field
          label="Policy URL"
          name="url"
          type="url"
          required
          maxLength={2048}
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="https://example.com/policy"
          hint="The engine checks this URL for changes and assesses the impact of each new version."
          errorMessage={fieldErrors['url']}
          className="pol-input"
        />
      </div>

      {showBusyStatus ? (
        <div role="status" className="pol-form-status">
          <span aria-hidden="true" className="pol-spinner" />
          Saving baseline…
        </div>
      ) : null}

      {showResult && created ? (
        <div role="status" className="pol-result">
          <span aria-hidden="true" className="pol-result-icon">
            <CircleCheck size={16} strokeWidth={1.8} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="pol-result-title">First version saved as the baseline.</p>
            <p className="pol-result-detail">
              We'll compare future versions against this.
            </p>
            <div className="pol-result-actions">
              <LinkButton
                to={policyDetailPath(created.id)}
                className="pol-btn pol-outline"
              >
                Open policy
              </LinkButton>
              <Button
                variant="ghost"
                className="pol-btn pol-ghost"
                onClick={resetForAnother}
              >
                Add another
              </Button>
            </div>
          </div>
        </div>
      ) : null}

      {showError && errorMessage ? (
        <div role="alert" className="pol-alert">
          <span aria-hidden="true" className="pol-alert-icon">
            <CircleAlert size={16} strokeWidth={1.8} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="pol-alert-title">
              {phase === 'baselineError'
                ? 'The policy was saved, but the first check failed.'
                : 'The policy could not be saved.'}
            </p>
            <p className="pol-result-detail">{errorMessage}</p>
            {phase === 'baselineError' ? (
              <div className="pol-result-actions">
                <Button
                  className="pol-btn pol-primary"
                  onClick={() => void retryBaseline()}
                >
                  Retry
                </Button>
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {phase !== 'success' ? (
        <div className="pol-form-actions">
          <Button
            type="submit"
            className={cn('pol-btn pol-primary', isBusy && 'pointer-events-none')}
            disabled={isBusy}
            isLoading={isBusy}
            aria-busy={isBusy || undefined}
          >
            {isBusy ? 'Saving baseline…' : 'Add policy'}
          </Button>
        </div>
      ) : null}
    </form>
  )
}
