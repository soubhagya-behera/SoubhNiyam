import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ChevronRight, Lightbulb } from 'lucide-react'
import { isApiError, toErrorMessage } from '../../api/errors'
import { getRecommendationDetail } from '../../api/recommendations'
import type {
  ImpactBand,
  Policy,
  RecommendationDetail,
} from '../../api/types'
import {
  assessmentDetailPath,
  policyDetailPath,
  ROUTES,
} from '../../app/routes'
import { PageContainer } from '../../components/layout/PageContainer'
import {
  EmptyState,
  ErrorState,
  SkeletonRows,
} from '../../components/ui/AsyncState'
import { StatusChip } from '../../components/ui/StatusChip'
import { useAsyncData } from '../../hooks/useAsyncData'
import { usePolicyDirectory } from '../../hooks/usePolicyDirectory'
import { useConceptCatalog } from '../../hooks/useConceptCatalog'
import { actionGuidance } from '../../lib/actionGuidance'
import {
  actionKindLabel,
  bandColor,
  bandLabel,
  formatDateTime,
  formatRelativeTime,
} from '../../lib/format'
import { cn } from '../../lib/cn'
import './recommendations.css'

const CHIP_CLASSES =
  'inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#0e1717] text-accent sm:h-[60px] sm:w-[60px] sm:rounded-[14px]'

const ACTION_LINK_CLASSES = cn(
  'ix-btn ix-secondary ix-lift inline-flex min-h-11 items-center justify-center rounded-[10px] border px-6 py-3.5',
  'font-body text-control text-ink',
  'border-[#29333f] bg-transparent transition-colors duration-150 ease-standard',
  'hover:border-[#41505f] hover:bg-hover',
)

function FactCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="rounded-[14px] border border-line bg-surface px-5 py-4">
      <dt className="type-label text-ink-ghost">{label}</dt>
      <dd className="mt-3 font-body text-base text-ink">{children}</dd>
    </div>
  )
}

/**
 * User-facing message for a failed recommendation load. Unknown or
 * foreign ids answer `404` without revealing whether the row exists;
 * every other failure surfaces the backend's own message verbatim.
 */
export function toRecommendationError(error: unknown): string {
  if (isApiError(error) && error.status === 404) {
    return 'This recommendation no longer exists.'
  }
  return toErrorMessage(error)
}

/**
 * Display facts for one persisted recommendation, derived from
 * `GET /api/v1/me/recommendations/{recommendationId}`.
 *
 * Every value below is a persisted fact rendered verbatim — nothing
 * is recomputed here. `conceptCode` stays `null` for the
 * assessment-level `NONE_REQUIRED` closure row, which belongs to no
 * single concept; the view omits the concept field in that case
 * instead of printing a literal "null".
 *
 * The optional policy directory resolves the affected policy's real
 * name. Without a match (or without a directory at all) the neutral
 * `Unknown policy` fallback is used — a raw policy id is never
 * rendered as text.
 */
export interface RecommendationFacts {
  headline: string
  conceptCode: string | null
  score: number
  band: ImpactBand
  bandDisplay: string
  ruleId: string
  ruleOrder: number
  rulesVersion: number
  assessedDisplay: string
  assessedValue: string
  ageDisplay: string
  policyPath: string
  policyName: string
  policyKnown: boolean
  versionDisplay: string
  assessmentId: string
}

export function toRecommendationFacts(
  detail: RecommendationDetail,
  directory?: Record<string, Policy>,
): RecommendationFacts {
  const policy = directory?.[detail.policyId] ?? null
  return {
    headline: actionKindLabel(detail.actionKind),
    conceptCode: detail.conceptCode,
    score: detail.personalizedNormalized,
    band: detail.personalizedBand,
    bandDisplay: bandLabel(detail.personalizedBand),
    ruleId: detail.ruleId,
    ruleOrder: detail.ruleOrder,
    rulesVersion: detail.recommendationRulesVersion,
    assessedDisplay: formatDateTime(detail.createdAt),
    assessedValue: detail.createdAt,
    ageDisplay: formatRelativeTime(detail.createdAt),
    policyPath: policyDetailPath(detail.policyId),
    policyName: policy ? policy.name : 'Unknown policy',
    policyKnown: policy !== null,
    versionDisplay: `Version ${detail.versionNumber}`,
    assessmentId: detail.assessmentId,
  }
}

/**
 * One persisted recommendation with its assessment navigation, from
 * `GET /api/v1/me/recommendations/{recommendationId}`.
 *
 * The page speaks the user's language: the engine's rule identifiers
 * are folded into a technical-details disclosure, the concept is named
 * through the shared catalog, and the action is explained with the
 * generic plain-language guidance from `lib/actionGuidance.ts`.
 */
export function RecommendationDetailPage() {
  const { recommendationId } = useParams<{ recommendationId: string }>()

  const detail = useAsyncData<RecommendationDetail>(
    (signal) =>
      getRecommendationDetail(recommendationId ?? '', signal).catch(
        (error: unknown) => {
          // Map here so the shared error state carries the user-facing
          // message; aborts still propagate untouched for cancellation.
          if (error instanceof DOMException && error.name === 'AbortError') {
            throw error
          }
          throw new Error(toRecommendationError(error))
        },
      ),
    () => false,
    { enabled: Boolean(recommendationId) },
  )

  const directory = usePolicyDirectory(Boolean(recommendationId))
  const catalog = useConceptCatalog(Boolean(recommendationId))

  if (!recommendationId) {
    return (
      <div className="recommendations-page">
        <PageContainer>
          <EmptyState
            title="Recommendation not found"
            description="That recommendation reference is missing from the URL."
            action={
              <Link to={ROUTES.app} className={ACTION_LINK_CLASSES}>
                Back to overview
              </Link>
            }
          />
        </PageContainer>
      </div>
    )
  }

  const data = detail.data
  const facts = data
    ? toRecommendationFacts(data, directory.directory)
    : null
  const guidance = data ? actionGuidance(data.actionKind) : null
  const conceptLabel = facts?.conceptCode
    ? catalog.labelFor(facts.conceptCode)
    : null

  const headerLinks = [
    ...(facts
      ? [
          { to: facts.policyPath, label: 'View policy' },
          {
            to: assessmentDetailPath(facts.assessmentId),
            label: 'View assessment',
          },
        ]
      : []),
    { to: ROUTES.app, label: 'Back to overview' },
  ]

  return (
    <div className="recommendations-page">
      <PageContainer>
        <header className="border-b border-line pb-10 lg:pb-8">
          <p className="type-label font-medium text-accent">Recommendation</p>
          <div className="mt-5 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <h1 className="type-section text-ink">
                {facts ? facts.headline : 'Recommendation'}
              </h1>
              {facts ? (
                <p className="type-body mt-5 max-w-prose text-ink-secondary">
                  {facts.policyKnown
                    ? `${facts.policyName} · ${facts.versionDisplay}`
                    : facts.versionDisplay}
                </p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-3">
              {headerLinks.map((link) => (
                <Link key={link.label} to={link.to} className={ACTION_LINK_CLASSES}>
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </header>

        {detail.isInitialLoading ? <SkeletonRows rows={3} /> : null}

        {detail.status === 'error' && detail.errorMessage ? (
          <ErrorState message={detail.errorMessage} onRetry={detail.reload} />
        ) : null}

        {facts && guidance ? (
          <>
          <section className="py-10 lg:py-7">
            <h2 className="type-subheading font-semibold text-ink">
              What is recommended
            </h2>
            <div className="mt-6 rounded-[14px] border border-line bg-surface p-5 sm:p-7">
              <div className="flex items-start gap-4 sm:gap-7">
                <span aria-hidden="true" className={CHIP_CLASSES}>
                  <Lightbulb
                    className="h-6 w-6 sm:h-[26px] sm:w-[26px]"
                    strokeWidth={1.8}
                  />
                </span>
                <div className="min-w-0">
                  <p className="font-body text-[17px] font-semibold leading-6 text-ink">
                    {guidance.headline}
                  </p>
                  <p className="mt-0.5 max-w-prose font-body text-sm leading-6 text-ink-secondary">
                    {guidance.why}
                  </p>
                </div>
              </div>
              {guidance.steps.length > 0 ? (
                <ol className="mt-6 flex flex-col gap-3 pl-16 sm:pl-[76px]">
                  {guidance.steps.map((step, index) => (
                    <li key={step} className="flex items-start gap-3">
                      <span
                        aria-hidden="true"
                        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-raised font-body text-[13px] font-semibold tabular-nums text-accent-soft"
                      >
                        {index + 1}
                      </span>
                      <span className="font-body text-sm leading-6 text-ink-secondary">
                        {step}
                      </span>
                    </li>
                  ))}
                </ol>
              ) : null}
            </div>
          </section>

          <section className="py-10 lg:py-7">
            <h2 className="type-subheading font-semibold text-ink">
              At a glance
            </h2>
            <dl className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <FactCard label="Impact">
                <StatusChip
                  label={facts.bandDisplay}
                  tone={facts.band === 'NONE' ? 'neutral' : 'accent'}
                  className={bandColor(facts.band)}
                />
              </FactCard>
              <FactCard label="Score">{facts.score}</FactCard>
              <FactCard label="Source policy">
                {facts.policyKnown ? (
                  <Link
                    to={facts.policyPath}
                    className="transition-colors duration-150 ease-standard hover:text-accent-soft"
                  >
                    {facts.policyName}
                  </Link>
                ) : (
                  <span>{facts.policyName}</span>
                )}
              </FactCard>
              <FactCard label="Detected">
                <time dateTime={facts.assessedValue}>
                  {facts.assessedDisplay}
                </time>
                <span className="ml-2 text-sm text-ink-ghost">
                  {facts.ageDisplay}
                </span>
              </FactCard>
              {conceptLabel ? (
                <FactCard label="Concept">{conceptLabel}</FactCard>
              ) : null}
            </dl>
          </section>

          <section className="py-10 lg:py-7">
            <details className="group rounded-[14px] border border-line bg-surface px-5 py-4 transition-colors duration-150 ease-standard hover:border-line-strong hover:bg-raised">
              <summary className="flex cursor-pointer list-none items-center gap-2 font-body text-sm text-ink-ghost transition-colors duration-150 ease-standard hover:text-accent-soft">
                <ChevronRight
                  size={14}
                  strokeWidth={1.8}
                  aria-hidden="true"
                  className={cn(
                    'transition-transform duration-150 ease-standard',
                    'group-open:rotate-90',
                  )}
                />
                Technical details
              </summary>
              <dl className="mt-5 grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-3">
                <div>
                  <dt className="type-label text-ink-ghost">Rule</dt>
                  <dd className="mt-2 font-body text-sm text-ink-secondary">
                    {facts.ruleId}
                  </dd>
                </div>
                <div>
                  <dt className="type-label text-ink-ghost">Order</dt>
                  <dd className="mt-2 font-body text-sm text-ink-secondary">
                    {facts.ruleOrder}
                  </dd>
                </div>
                <div>
                  <dt className="type-label text-ink-ghost">Rules version</dt>
                  <dd className="mt-2 font-body text-sm text-ink-secondary">
                    v{facts.rulesVersion}
                  </dd>
                </div>
              </dl>
            </details>
          </section>
          </>
        ) : null}
      </PageContainer>
    </div>
  )
}
