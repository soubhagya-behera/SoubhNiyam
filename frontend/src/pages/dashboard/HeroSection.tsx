import { LinkButton } from '../../components/ui/Button'
import { ROUTES } from '../../app/routes'
import './dashboard.css'

/**
 * Compact welcome. One title, one sentence and one action: the first screen
 * is for orienting the user, not for repeating marketing copy.
 */
export function HeroSection() {
  return (
    <header className="ov-masthead">
      <div>
        <p className="type-label ov-eyebrow">Overview</p>
        <h1 className="ov-heading">Your policy intelligence workspace</h1>
        <p className="ov-lede">
          Track policy changes, understand their impact and know what needs
          your attention.
        </p>
      </div>
      <div className="ov-actions">
        <LinkButton
          to={`${ROUTES.policies}?add=1`}
          className="ov-btn ov-primary"
        >
          Add a policy
        </LinkButton>
      </div>
    </header>
  )
}
