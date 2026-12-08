/**
 * Plain-language guidance for the engine's recommendation vocabulary.
 *
 * The backend's four action kinds are a frozen code vocabulary (ADR-009,
 * RECOMMENDATION_RULES_VERSION = 1). This module translates each kind
 * into honest, generic privacy guidance: what is recommended, why it
 * matters, and what the user can do next. It describes *the user's*
 * options as a data subject — it never claims SoubhNiyam itself can
 * perform any action.
 */
import type { RecommendationActionKind } from '../api/types'

export interface ActionGuidance {
  /** What is recommended, as a short imperative headline. */
  headline: string
  /** One honest paragraph about why this item exists. */
  why: string
  /** Concrete, generic next steps a person can take themselves. */
  steps: string[]
}

const GUIDANCE: Record<
  RecommendationActionKind,
  ActionGuidance
> = {
  EXERCISE_DELETION: {
    headline: 'Consider deleting your data',
    why: 'The change touched the parts of the policy that cover deleting your data — for example the deletion-rights or retention wording. What you could delete yesterday may work differently now.',
    steps: [
      'Open the service and look for its account-deletion or data-erasure option.',
      'If no self-service option exists, use the privacy contact or request channel the policy names.',
      'Ask what data they hold, and request erasure where you want it.',
    ],
  },
  OPT_OUT_SHARING: {
    headline: 'Opt out of data sharing',
    why: 'The change affects how the service shares data with third parties — advertising or sharing clauses moved or were rewritten.',
    steps: [
      'Check the service’s privacy settings for sharing, advertising, or “partners” toggles.',
      'Use any opt-out or Do Not Sell/Share link the policy or site provides.',
      'Revisit after a future check to see whether the wording moved again.',
    ],
  },
  REVIEW_SETTINGS: {
    headline: 'Review your settings',
    why: 'The change scored high enough against your sensitivity profile that a settings review is worth your time, even when no single rule applies.',
    steps: [
      'Open the assessment below to see exactly which concepts were affected.',
      'Skim the policy’s settings for those topics.',
      'Adjust what you are comfortable with, or archive the policy if it no longer matters.',
    ],
  },
  NONE_REQUIRED: {
    headline: 'No action required',
    why: 'This assessment found nothing worth acting on at your current sensitivity levels. It is recorded so the history is complete.',
    steps: [],
  },
}

/** Unknown future kinds fall back to the neutral closure guidance. */
export function actionGuidance(kind: string): ActionGuidance {
  return GUIDANCE[kind as RecommendationActionKind] ?? GUIDANCE.NONE_REQUIRED
}
