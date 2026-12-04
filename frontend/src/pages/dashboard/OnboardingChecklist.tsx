import { Check } from 'lucide-react'
import { LinkButton } from '../../components/ui/Button'
import { ROUTES } from '../../app/routes'
import { cn } from '../../lib/cn'
import './dashboardStates.css'

const STEPS = [
  {
    title: 'Track a policy',
    detail: 'Add the URL of a privacy policy or terms document you want watched.',
  },
  {
    title: 'Establish its baseline',
    detail: 'The first check saves the current wording so later versions can be compared.',
  },
  {
    title: 'Understand its impact',
    detail: 'When a change is detected you see what changed, why it matters and what to do.',
  },
] as const

/**
 * First-run setup as a connected workflow. Progress is only shown when the
 * caller can support it with real application state; nothing is pre-ticked.
 */
export function OnboardingChecklist({ completed = 0 }: { completed?: number }) {
  const done = Math.min(STEPS.length, Math.max(0, completed))

  return (
    <section className="ov-setup" aria-labelledby="ov-setup-title">
      <div className="ov-section-head">
        <div>
          <p className="type-label ov-eyebrow">Get started</p>
          <h2 className="type-subheading" id="ov-setup-title">
            Set up your workspace
          </h2>
        </div>
        {done > 0 ? (
          <p className="ov-section-note">{done} of 3 steps complete</p>
        ) : null}
      </div>

      <ol className="ov-workflow">
        {STEPS.map((step, index) => {
          const isDone = index < done
          return (
            <li
              key={step.title}
              className={cn('ov-workflow-step', isDone && 'ov-step-done')}
            >
              <span className="ov-step-marker" aria-hidden="true">
                {isDone ? <Check size={15} strokeWidth={2} /> : index + 1}
              </span>
              <span className="ov-workflow-copy">
                <span className="ov-step-title">{step.title}</span>
                <span className="ov-step-detail">{step.detail}</span>
              </span>
              {index < STEPS.length - 1 ? (
                <span className="ov-signal-track" aria-hidden="true">
                  <span className="ov-signal" />
                </span>
              ) : null}
            </li>
          )
        })}
      </ol>

      <div className="ov-onboard-actions">
        <LinkButton
          to={ROUTES.home}
          variant="secondary"
          className="ov-btn ov-outline"
        >
          See how SoubhNiyam works
        </LinkButton>
      </div>
    </section>
  )
}
