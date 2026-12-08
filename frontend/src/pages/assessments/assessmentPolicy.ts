import type { Policy } from '../../api/types'

export const ASSESSMENT_POLICY_PAGE_SIZE = 50
export const ASSESSMENT_POLICY_FALLBACK = 'Unknown policy'

export interface ResolvedAssessmentPolicy {
  name: string
  known: boolean
}

export function toAssessmentPolicyDirectory(
  policies: Policy[] | null | undefined,
): Record<string, Policy> {
  const directory: Record<string, Policy> = {}
  if (!policies) return directory
  for (const policy of policies) {
    directory[policy.id] = policy
  }
  return directory
}

export function assessmentPolicyName(
  directory: Record<string, Policy> | null | undefined,
  policyId: string | null | undefined,
  isLoading: boolean,
): ResolvedAssessmentPolicy {
  if (isLoading) return { name: 'Loading…', known: false }
  const entry = policyId && directory ? directory[policyId] : undefined
  if (entry) return { name: entry.name, known: true }
  return { name: ASSESSMENT_POLICY_FALLBACK, known: false }
}
