import { describe, expect, it } from 'vitest'
import { actionGuidance } from './actionGuidance'

describe('actionGuidance', () => {
  it('describes every known action kind without promising app features', () => {
    for (const kind of [
      'EXERCISE_DELETION',
      'OPT_OUT_SHARING',
      'REVIEW_SETTINGS',
      'NONE_REQUIRED',
    ]) {
      const guidance = actionGuidance(kind)
      expect(guidance.headline.length).toBeGreaterThan(0)
      expect(guidance.why.length).toBeGreaterThan(0)
      expect(Array.isArray(guidance.steps)).toBe(true)
    }
  })

  it('keeps the closure row honest and step-free', () => {
    const guidance = actionGuidance('NONE_REQUIRED')
    expect(guidance.headline).toBe('No action required')
    expect(guidance.steps).toEqual([])
  })

  it('falls back to neutral guidance for unknown kinds', () => {
    expect(actionGuidance('SOMETHING_NEW').headline).toBe('No action required')
  })
})
