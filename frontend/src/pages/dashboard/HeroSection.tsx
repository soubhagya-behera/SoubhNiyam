import { LinkButton } from '../../components/ui/Button'
import { ROUTES } from '../../app/routes'
import './dashboard.css'

/**
 * Compact overview heading. The full-width editorial hero is gone: this block
 * gives the title, one sentence of context and the two existing actions, so
 * the first screen can get straight to the data.
 */
export function HeroSection() {
  return (
    <header className="ov-masthead">
      <div>
        <p className="type-label ov-eyebrow">Overview</p>
        <h1 className="ov-heading">
          What changed, and what needs your attention.
        </h1>
        <p className="ov-lede">
          A live view of the policies you track, the impact recorded for their
          changes, and the next step worth taking.
        </p>
      </div>
      <div className="ov-actions">
        <LinkButton
          to={`${ROUTES.policies}?add=1`}
          className="ov-btn ov-primary"
        >
          Add a policy
        </LinkButton>
        <LinkButton
          to={ROUTES.policies}
          variant="secondary"
          className="ov-btn ov-outline"
        >
          View policies
        </LinkButton>
      </div>
    </header>
  )
}
