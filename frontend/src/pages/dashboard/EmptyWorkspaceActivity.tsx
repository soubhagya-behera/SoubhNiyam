import { BellRing, ClipboardList, Lightbulb } from 'lucide-react'
import './dashboardStates.css'

const AREAS = [
  {
    label: 'Recent policy changes',
    detail: 'Appears when a tracked document has a new observed version.',
    icon: BellRing,
  },
  {
    label: 'Latest assessments',
    detail: 'Appears when a change is scored against your privacy profile.',
    icon: ClipboardList,
  },
  {
    label: 'Open recommendations',
    detail: 'Appears when an assessment suggests an action for you.',
    icon: Lightbulb,
  },
] as const

/** Where future activity will surface — no placeholder data, no card grid. */
export function EmptyWorkspaceActivity() {
  return (
    <section className="ov-section" aria-label="Workspace activity">
      <div className="ov-section-head">
        <h2 className="type-subheading">Your workspace activity</h2>
        <p className="ov-section-note">
          Nothing recorded yet
        </p>
      </div>
      <ul className="ov-workspace-areas">
        {AREAS.map(({ label, detail, icon: Icon }) => (
          <li key={label}>
            <Icon size={16} strokeWidth={1.8} aria-hidden="true" />
            <span>
              <strong>{label}</strong>
              <span>{detail}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="ov-empty-note">
        These areas fill in automatically after you add a policy and its first
        check records a baseline.
      </p>
    </section>
  )
}
