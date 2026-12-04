import { LinkButton } from '../../components/ui/Button'
import { ROUTES } from '../../app/routes'
import './dashboard.css'

const STEPS = [
  {
    title: 'Add a privacy policy you care about.',
    detail: 'Paste the URL of a policy page you want the engine to watch.',
  },
  {
    title: 'Save its first baseline.',
    detail: 'Right after you add it, we record the current wording so future changes can be compared against it.',
  },
  {
    title: 'We explain future changes and their impact.',
    detail: 'When the policy changes, you will see what changed, how it affects you, and what you can do.',
  },
] as const

/** Compact first-run guidance, shown only for a confirmed empty account. */
export function OnboardingChecklist() {
  return (
    <section className="ov-section" aria-label="Get started">
      <div className="ov-section-head">
        <p className="type-label ov-eyebrow">Get started</p>
        <p className="ov-section-note">Three steps to your first result.</p>
      </div>
      <ol className="ov-onboard">
        {STEPS.map((step, index) => (
          <li key={step.title}>
            <span className="ov-step-num" aria-hidden="true">
              {String(index + 1).padStart(2, '0')}
            </span>
            <span className="ov-step-title">{step.title}</span>
            <span className="ov-step-detail">{step.detail}</span>
          </li>
        ))}
      </ol>
      <div className="ov-onboard-actions">
        <LinkButton
          to={`${ROUTES.policies}?add=1`}
          className="ov-btn ov-primary"
        >
          Add your first policy
        </LinkButton>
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
