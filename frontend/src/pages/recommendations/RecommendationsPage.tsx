import { Link } from 'react-router-dom'
import { Fragment, useMemo } from 'react'
import {
  ArrowRight,
  BarChart3,
  FileText,
  Info,
  Lightbulb,
  RefreshCw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import { listRecommendations } from '../../api/recommendations'
import { listImpactAssessments } from '../../api/impact'
import { PageContainer } from '../../components/layout/PageContainer'
import { ErrorState, SkeletonRows } from '../../components/ui/AsyncState'
import { StatusChip } from '../../components/ui/StatusChip'
import { ConceptTag } from '../../components/ui/ConceptTag'
import {
  assessmentDetailPath,
  policyDetailPath,
  recommendationDetailPath,
} from '../../app/routes'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useConceptCatalog } from '../../hooks/useConceptCatalog'
import {
  POLICY_NAME_FALLBACK,
  policyNameOf,
  usePolicyDirectory,
  type PolicyDirectory,
} from '../../hooks/usePolicyDirectory'
import {
  RECOMMENDATION_POLICY_LOOKUP_PAGE_SIZE,
  isActionableRecommendation,
  toAssessmentPolicyMap,
} from '../../lib/recommendationDisplay'
import {
  actionKindLabel,
  bandDescription,
  bandLabel,
  bandColor,
  formatRelativeTime,
} from '../../lib/format'
import { cn } from '../../lib/cn'
import type {
  ImpactAssessmentSummary,
  ImpactBand,
  RecommendationSummary,
} from '../../api/types'
import './recommendations.css'

/**
 * Recommended actions — the to-do surface.
 *
 * The recommendation engine derives each item deterministically from one
 * impact assessment, so every row can name the policy it came from, the
 * privacy concept it is about, and the band that triggered it. The
 * surface is read-only by design: recommendations are append-only rows
 * tied to their assessment, so there is nothing here to dismiss — a
 * fresh check simply produces the next assessment.
 */

export const RECOMMENDATION_LIST_PAGE_SIZE = 50

/**
 * Pure row facts assembled once per item so the render stays declarative
 * and the resolution order is testable: the assessments feed supplies
 * the policy id, the directory supplies the name.
 */
export interface RecommendationRowFacts {
  headline: string
  band: ImpactBand
  bandText: string
  score: number
  why: string
  age: string
  policyId: string | null
  policyName: string
  policyKnown: boolean
}

export function toRecommendationRowFacts(
  item: RecommendationSummary,
  assessmentPolicyMap: Record<string, string>,
  directory: PolicyDirectory,
  conceptLabels: Record<string, string>,
): RecommendationRowFacts {
  const policyId = assessmentPolicyMap[item.assessmentId] ?? null
  const resolved = policyId
    ? policyNameOf(directory, policyId)
    : { name: POLICY_NAME_FALLBACK, known: false }
  const concept = item.conceptCode
    ? (conceptLabels[item.conceptCode] ?? item.conceptCode)
    : null

  return {
    headline: actionKindLabel(item.actionKind),
    band: item.personalizedBand,
    bandText: bandLabel(item.personalizedBand),
    score: item.personalizedNormalized,
    why: recommendationWhyLine(item.personalizedBand, concept),
    age: formatRelativeTime(item.createdAt),
    policyId,
    policyName: resolved.name,
    policyKnown: resolved.known,
  }
}

/**
 * One honest sentence describing why this item exists: the band that
 * triggered it and, where known, the concept it concerns. Never claims
 * more than the summary payload carries.
 */
export function recommendationWhyLine(
  band: ImpactBand,
  concept: string | null,
): string {
  const bandSentence = bandDescription(band)
  return concept
    ? `${bandSentence} Triggered by the ${concept} finding in your impact assessment.`
    : `${bandSentence} Triggered by your impact assessment for this policy.`
}

const ICON_CHIP_CLASSES =
  'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0e1717] text-accent sm:h-[60px] sm:w-[60px] sm:rounded-[14px]'

const WORKFLOW_STEPS = [
  { title: 'Policy change', state: 'Detected', icon: FileText },
  { title: 'Impact assessment', state: 'Evaluated', icon: BarChart3 },
  { title: 'Recommendation', state: 'Suggested', icon: Lightbulb },
] as const

function recommendationIcon(actionKind: string): LucideIcon {
  switch (actionKind) {
    case 'EXERCISE_DELETION':
      return Trash2
    case 'OPT_OUT_SHARING':
      return Share2
    case 'REVIEW_SETTINGS':
      return SlidersHorizontal
    default:
      return ShieldCheck
  }
}

export function RecommendationsPage() {
  return (
    <div className="recommendations-page">
      <PageContainer>
        <header className="pb-8 lg:pb-10">
          <div className="max-w-[620px]">
            <p className="type-label font-medium text-accent">
              Recommended actions
            </p>
            <h1 className="type-section mt-5 text-ink">What you can do next</h1>
            <p className="type-body mt-5 text-ink-secondary">
              When a tracked policy changes in a way your sensitivity profile
              scores as worth attention, the engine derives one deterministic
              suggestion. SoubhNiyam explains and points the way — it never
              applies a change for you. A suggestion stays until a newer check
              replaces it. This is the complete list of open suggestions.
            </p>
          </div>
        </header>

        <div className="border-b border-line pb-8 lg:pb-10">
          <RecommendationWorkflow />
        </div>

        <RecommendationList />
      </PageContainer>
    </div>
  )
}

function RecommendationWorkflow() {
  return (
    <section
      aria-labelledby="recommendation-workflow-title"
      className="rounded-[14px] border border-line bg-surface px-5 py-5 sm:px-7 sm:py-6"
    >
      <p
        id="recommendation-workflow-title"
        className="type-label text-ink-ghost"
      >
        How a recommendation is generated
      </p>
      <div className="mt-5 flex flex-col sm:flex-row sm:items-center">
        {WORKFLOW_STEPS.map((step, index) => {
          const Icon = step.icon
          return (
            <Fragment key={step.title}>
              {index > 0 ? (
                <span
                  aria-hidden="true"
                  className="ml-[23px] h-6 w-px shrink-0 bg-line sm:hidden"
                />
              ) : null}
              <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
                <span
                  aria-hidden="true"
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0e1717] text-accent"
                >
                  <Icon size={20} strokeWidth={1.8} />
                </span>
                <div className="min-w-0">
                  <p className="font-body text-sm font-semibold leading-5 text-ink">
                    {step.title}
                  </p>
                  <p className="font-body text-xs leading-5 text-ink-ghost">
                    {step.state}
                  </p>
                </div>
              </div>
              {index < WORKFLOW_STEPS.length - 1 ? (
                <span
                  aria-hidden="true"
                  className="hidden flex-1 items-center gap-2 px-3 sm:flex"
                >
                  <span className="h-px w-full bg-line" />
                  <ArrowRight
                    size={16}
                    strokeWidth={1.8}
                    className="shrink-0 text-ink-ghost"
                  />
                </span>
              ) : null}
            </Fragment>
          )
        })}
      </div>
      <div className="mt-5 flex items-start gap-2.5 border-t border-line pt-4 sm:mt-6">
        <Info
          size={16}
          strokeWidth={1.8}
          aria-hidden="true"
          className="mt-0.5 shrink-0 text-accent"
        />
        <p className="font-body text-xs leading-5 text-ink-ghost">
          Deterministic process · Never automatically applied
        </p>
      </div>
    </section>
  )
}

export function RecommendationList() {
  const catalog = useConceptCatalog()
  const directory = usePolicyDirectory()
  const state = useAsyncData<RecommendationSummary[]>(
    (signal) =>
      listRecommendations(
        { page: 0, size: RECOMMENDATION_LIST_PAGE_SIZE },
        signal,
      ),
    (data) => data.filter(isActionableRecommendation).length === 0,
  )

  // Same lookup chain as the dashboard panel: assessment feed -> policy
  // directory, so names cannot disagree between the two surfaces.
  const assessments = useAsyncData<ImpactAssessmentSummary[]>(
    (signal) =>
      listImpactAssessments(
        { page: 0, size: RECOMMENDATION_POLICY_LOOKUP_PAGE_SIZE },
        signal,
      ),
    () => false,
  )
  const assessmentPolicyMap = useMemo(
    () => toAssessmentPolicyMap(assessments.data),
    [assessments.data],
  )

  const actionable = state.data?.filter(isActionableRecommendation) ?? []

  return (
    <section className="py-10 lg:py-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="type-subheading font-semibold text-ink">
            Open suggestions
          </h2>
          <p className="type-body mt-2 max-w-prose text-ink-secondary">
            Generated from your impact assessments.
          </p>
        </div>
        <div className="flex flex-wrap justify-end gap-3 sm:shrink-0">
          <button
            type="button"
            onClick={state.reload}
            className={cn(
              'ix-btn ix-secondary ix-lift inline-flex min-h-11 items-center justify-center gap-2.5 rounded-[10px] border px-6 py-3.5',
              'font-body text-control leading-6 tracking-[0.01em]',
              'border-accent/40 bg-transparent text-accent',
              'transition-colors duration-150 ease-standard',
              'hover:border-accent/70 hover:bg-accent/10',
              'disabled:cursor-not-allowed disabled:opacity-50',
            )}
          >
            <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
            Refresh
          </button>
        </div>
      </div>
      <div className="mt-8">
        {state.isInitialLoading || assessments.isInitialLoading ? (
          <SkeletonRows rows={3} />
        ) : null}

        {state.status === 'error' && state.errorMessage ? (
          <ErrorState message={state.errorMessage} onRetry={state.reload} />
        ) : null}

        {state.isEmpty ? (
          <div
            role="status"
            className="flex flex-col items-center rounded-[14px] border border-line bg-surface px-6 py-12 text-center sm:py-16"
          >
            <span
              aria-hidden="true"
              className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0e1717] text-accent sm:h-16 sm:w-16"
            >
              <Lightbulb className="h-7 w-7" strokeWidth={1.8} />
            </span>
            <h3 className="type-subheading mt-5 font-semibold text-ink">
              No suggestion needs action right now
            </h3>
            <p className="type-body mt-3 max-w-xl text-ink-secondary">
              Assessments that end in “no action required” never appear here.
              When a change affects you enough to recommend something, it shows
              up in this list.
            </p>
          </div>
        ) : null}

        {actionable.length > 0 ? (
          <ul className="flex flex-col gap-4">
            {actionable.map((item) => (
              <RecommendationCard
                key={item.id}
                item={item}
                assessmentPolicyMap={assessmentPolicyMap}
                directory={directory.directory}
                conceptLabels={catalog.labels}
              />
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  )
}

interface RecommendationCardProps {
  item: RecommendationSummary
  assessmentPolicyMap: Record<string, string>
  directory: PolicyDirectory
  conceptLabels: Record<string, string>
}

function RecommendationCard({
  item,
  assessmentPolicyMap,
  directory,
  conceptLabels,
}: RecommendationCardProps) {
  const facts = toRecommendationRowFacts(
    item,
    assessmentPolicyMap,
    directory,
    conceptLabels,
  )

  const Icon = recommendationIcon(item.actionKind)

  return (
    <li
      className={cn(
        'flex flex-col gap-4 rounded-[14px] border border-line bg-surface px-5 py-4',
        'transition-colors duration-150 ease-standard',
        'hover:border-line-strong hover:bg-raised',
        'sm:flex-row sm:items-start sm:gap-7 sm:px-7 sm:py-3.5',
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-4 sm:gap-7">
        <span aria-hidden="true" className={ICON_CHIP_CLASSES}>
          <Icon
            className="h-6 w-6 sm:h-[26px] sm:w-[26px]"
            strokeWidth={1.8}
          />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h3 className="font-body text-[17px] font-semibold leading-6 text-ink">
              {facts.headline}
            </h3>
            <StatusChip
              label={facts.bandText}
              tone={facts.band === 'NONE' ? 'neutral' : 'accent'}
              className={bandColor(facts.band)}
            />
            <ConceptTag code={item.conceptCode} labels={conceptLabels} />
          </div>

          <p className="mt-0.5 max-w-prose font-body text-sm leading-6 text-ink-secondary">
            {facts.why}
          </p>

          <p className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 font-body text-sm text-ink-ghost">
            <span>
              About{' '}
              {facts.policyKnown && facts.policyId ? (
                <Link
                  to={policyDetailPath(facts.policyId)}
                  className="text-ink-secondary underline underline-offset-4 transition-colors duration-150 ease-standard hover:text-accent-soft"
                >
                  {facts.policyName}
                </Link>
              ) : (
                <span className="text-ink-ghost">{facts.policyName}</span>
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span>{facts.age}</span>
          </p>
        </div>
      </div>

      <div className="flex shrink-0 flex-col items-start gap-2 pl-16 sm:items-end sm:pl-0">
        <Link
          to={recommendationDetailPath(item.id)}
          className={cn(
            'ix-btn ix-lift inline-flex min-h-11 items-center justify-center rounded-[10px] border border-accent bg-accent px-6 py-3.5',
            'font-body text-control text-base leading-6 tracking-[0.01em]',
            'transition-colors duration-150 ease-standard',
            'hover:border-accent-soft hover:bg-accent-soft',
          )}
        >
          View details
        </Link>
        <Link
          to={assessmentDetailPath(item.assessmentId)}
          className="inline-flex min-h-11 items-center px-2 font-body text-sm text-ink-muted underline underline-offset-4 transition-colors duration-150 ease-standard hover:text-ink"
        >
          View assessment
        </Link>
      </div>
    </li>
  )
}

