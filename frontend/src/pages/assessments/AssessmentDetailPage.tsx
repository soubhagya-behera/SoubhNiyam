import type { ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { isApiError, toErrorMessage } from '../../api/errors'
import { getImpactAssessment } from '../../api/impact'
import { getVersionDiff, listPolicies } from '../../api/policies'
import type {
  ImpactAssessmentDetail,
  Policy,
  PolicyVersionDiff,
} from '../../api/types'
import { policyDetailPath, ROUTES } from '../../app/routes'
import { PageContainer } from '../../components/layout/PageContainer'
import {
  EmptyState,
  ErrorState,
  SkeletonRows,
} from '../../components/ui/AsyncState'
import { LinkButton } from '../../components/ui/Button'
import { HelperNote } from '../../components/ui/HelperNote'
import { StatusChip } from '../../components/ui/StatusChip'
import { useAsyncData } from '../../hooks/useAsyncData'
import { useConceptCatalog } from '../../hooks/useConceptCatalog'
import {
  bandColor,
  bandDescription,
  bandLabel,
  changeTypeLabel,
  formatDateTime,
} from '../../lib/format'
import { assessmentWhyParagraph } from './assessmentNarrative'
import {
  ASSESSMENT_POLICY_PAGE_SIZE,
  assessmentPolicyName,
  toAssessmentPolicyDirectory,
} from './assessmentPolicy'
import './assessments.css'
import './assessmentDetail.css'

export function toAssessmentError(error: unknown): string {
  if (isApiError(error) && error.status === 404) {
    return 'This assessment no longer exists.'
  }
  return toErrorMessage(error)
}

export function toVersionDiffError(): string {
  return 'The before/after text for this transition is not available right now.'
}

function scorePosition(score: number): string {
  return `${Math.min(100, Math.max(0, score))}%`
}

function MetaFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="asm-meta-fact">
      <dt className="type-label">{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function MeterRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="asm-meter-row">
      <span className="asm-meter-label">{label}</span>
      <span className="asm-meter-track" aria-hidden="true">
        <span className="asm-meter-fill" style={{ width: scorePosition(value) }} />
      </span>
      <strong className="asm-meter-value tabular-nums">{value}</strong>
    </div>
  )
}

/**
 * A single assessment rendered as an evaluation report: identity, the
 * persisted score, the narrative explaining it, the exact before/after text,
 * and the recorded concept lines. Every figure comes from the detail payload;
 * nothing is recomputed except presentation widths and labels.
 */
export function AssessmentDetailPage() {
  const { assessmentId } = useParams<{ assessmentId: string }>()

  const detail = useAsyncData<ImpactAssessmentDetail>(
    (signal) =>
      getImpactAssessment(assessmentId ?? '', signal).catch((error: unknown) => {
        if (error instanceof DOMException && error.name === 'AbortError') {
          throw error
        }
        throw new Error(toAssessmentError(error))
      }),
    () => false,
    { enabled: Boolean(assessmentId) },
  )

  const policies = useAsyncData<Policy[]>(
    (signal) =>
      listPolicies({ page: 0, size: ASSESSMENT_POLICY_PAGE_SIZE }, signal),
    () => false,
    { enabled: Boolean(assessmentId) },
  )
  const catalog = useConceptCatalog(Boolean(assessmentId))
  const data = detail.data
  const directory = toAssessmentPolicyDirectory(policies.data)
  const policy = data
    ? assessmentPolicyName(directory, data.policyId, policies.isInitialLoading)
    : null
  const title = policy?.known
    ? policy.name
    : data
      ? `${bandLabel(data.aggregateBand)} · ${data.aggregateScore}`
      : 'Impact assessment'

  const diff = useAsyncData<PolicyVersionDiff>(
    (signal) =>
      getVersionDiff(
        data?.policyId ?? '',
        data?.previousVersionNumber ?? 0,
        data?.versionNumber ?? 0,
        signal,
      ),
    () => false,
    { enabled: Boolean(data) },
  )

  const diffData = diff.data
  const why = data ? assessmentWhyParagraph(data, catalog.labelFor) : null
  const top = data?.breakdowns[0] ?? null
  const topLabel = top
    ? catalog.labelFor(top.conceptCode, top.conceptCode) ?? top.conceptCode
    : null

  if (!assessmentId) {
    return (
      <div className="assessments-page">
        <PageContainer>
          <EmptyState
            title="Assessment not found"
            description="That assessment reference is missing from the URL."
            action={
              <LinkButton to={ROUTES.assessments} variant="secondary" className="asm-outline-btn">
                Back to assessments
              </LinkButton>
            }
          />
        </PageContainer>
      </div>
    )
  }

  return (
    <div className="assessments-page">
      <PageContainer>
        <nav className="asm-crumbs" aria-label="Breadcrumb">
          <LinkButton to={ROUTES.assessments} variant="ghost" className="asm-crumb-link">
            Assessments
          </LinkButton>
          <span aria-hidden="true">/</span>
          <span className="asm-crumb-current">{title}</span>
        </nav>

        <header className="asm-report-head">
          <div className="asm-report-copy">
            <p className="type-label asm-eyebrow">Impact assessment</p>
            <h1 className="type-section asm-report-title">{title}</h1>
            {data ? (
              <>
                <p className="asm-report-meta">
                  {bandLabel(data.aggregateBand)} impact · v
                  {data.previousVersionNumber} → v{data.versionNumber}
                </p>
                <p className="type-body asm-lede">
                  Scored against the privacy profile recorded at assessment
                  time.
                </p>
              </>
            ) : null}
          </div>
          {data ? (
            <LinkButton
              to={policyDetailPath(data.policyId)}
              variant="secondary"
              className="asm-outline-btn"
            >
              View policy
            </LinkButton>
          ) : null}
        </header>

        {detail.isInitialLoading ? <SkeletonRows rows={3} /> : null}

        {detail.status === 'error' && detail.errorMessage ? (
          <ErrorState message={detail.errorMessage} onRetry={detail.reload} />
        ) : null}

        {data ? (
          <>
            <section className="asm-score-panel" aria-label="Assessment result">
              <div className="asm-score-lead">
                <p className="type-label asm-eyebrow">Overall impact score</p>
                <p className="asm-score-hero tabular-nums">
                  {data.aggregateScore}
                  <span>/ 100</span>
                </p>
                <div className="asm-score-track" aria-hidden="true">
                  <span
                    className="asm-score-marker"
                    style={{ left: scorePosition(data.aggregateScore) }}
                  />
                </div>
                <div className="asm-score-scale" aria-hidden="true">
                  <span>0</span>
                  <span>100</span>
                </div>
                <p className="asm-score-verdict">
                  <StatusChip
                    label={bandLabel(data.aggregateBand)}
                    tone={data.aggregateBand === 'NONE' ? 'neutral' : 'accent'}
                    className={`asm-chip ${bandColor(data.aggregateBand)}`}
                  />
                  <span>{bandDescription(data.aggregateBand)}</span>
                </p>
              </div>
              <dl className="asm-meta-list">
                <MetaFact label="Transition">
                  <span className="tabular-nums">
                    v{data.previousVersionNumber} → v{data.versionNumber}
                  </span>
                </MetaFact>
                <MetaFact label="Assessed">
                  <time dateTime={data.createdAt}>
                    {formatDateTime(data.createdAt)}
                  </time>
                </MetaFact>
                <MetaFact label="Rules version">
                  <span className="tabular-nums">
                    v{data.personalizationRulesVersion}
                  </span>
                </MetaFact>
                <MetaFact label="Recorded lines">
                  <span className="tabular-nums">{data.breakdowns.length}</span>
                </MetaFact>
              </dl>
            </section>

            <section className="asm-report-section">
              <div className="asm-section-head">
                <p className="type-label asm-eyebrow">Why this score</p>
                <h2 className="type-subheading">How the number was produced</h2>
              </div>
              {why ? (
                <p className="asm-narrative">{why}</p>
              ) : (
                <p className="asm-section-note">
                  No concept lines were recorded, so there is no breakdown to
                  explain.
                </p>
              )}
              {top ? (
                <div className="asm-evidence">
                  <div className="asm-evidence-title">
                    <span className="type-label">Highest-scoring factor</span>
                    <strong>{topLabel}</strong>
                    <span>{changeTypeLabel(top.changeType)}</span>
                  </div>
                  <div className="asm-evidence-meters">
                    <MeterRow label="System reading" value={top.systemNormalized} />
                    <MeterRow
                      label="With your profile"
                      value={top.personalizedNormalized}
                    />
                  </div>
                  <p className="asm-evidence-meta">
                    Sensitivity {top.effectiveSensitivity}/5 ·{' '}
                    {bandLabel(top.systemBand)} → {bandLabel(top.personalizedBand)}
                  </p>
                </div>
              ) : null}
            </section>

            <section className="asm-report-section">
              <div className="asm-section-head">
                <p className="type-label asm-eyebrow">Change context</p>
                <h2 className="type-subheading">What changed</h2>
              </div>
              <p className="asm-section-note">
                Before and after — the exact change rows recorded for v
                {data.previousVersionNumber} → v{data.versionNumber}.
              </p>

              {diff.isInitialLoading ? <SkeletonRows rows={2} /> : null}
              {diff.status === 'error' ? (
                <ErrorState message={toVersionDiffError()} />
              ) : null}
              {diffData?.changes.length === 0 ? (
                <p className="asm-section-note">
                  No text changes were recorded for this transition.
                </p>
              ) : null}
              {diffData && diffData.changes.length > 0 ? (
                <div className="asm-diff-list">
                  {diffData.changes.map((change) => (
                    <article className="asm-diff-item" key={change.id}>
                      <div className="asm-diff-top">
                        <span className="asm-change-type">
                          {changeTypeLabel(change.changeType)}
                        </span>
                        <span className="type-label">
                          Change v{diffData.fromVersion} → v{diffData.toVersion}
                        </span>
                      </div>
                      <div className="asm-compare">
                        <div className="asm-compare-cell asm-before">
                          <p className="type-label">Before · v{diffData.fromVersion}</p>
                          <p className="asm-diff-text">
                            {change.oldText ?? 'No previous text (added)'}
                          </p>
                        </div>
                        <div className="asm-compare-cell asm-after">
                          <p className="type-label">After · v{diffData.toVersion}</p>
                          <p className="asm-diff-text">
                            {change.newText ?? 'No current text (removed)'}
                          </p>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : null}
            </section>

            <section className="asm-report-section">
              <div className="asm-section-head">
                <p className="type-label asm-eyebrow">Score breakdown</p>
                <h2 className="type-subheading">Line by line</h2>
              </div>
              <p className="asm-section-note">
                Persisted concept lines in the order the engine recorded them.
              </p>
              {data.breakdowns.length > 0 ? (
                <ul className="asm-breakdown">
                  {data.breakdowns.map((row, index) => {
                    const label =
                      catalog.labelFor(row.conceptCode, row.conceptCode) ??
                      row.conceptCode
                    return (
                      <li className="asm-break-row" key={row.changeImpactId}>
                        <div className="asm-break-head">
                          <strong>{label}</strong>
                          <span>{changeTypeLabel(row.changeType)}</span>
                        </div>
                        <div className="asm-break-figures">
                          <MeterRow
                            label={`System (${bandLabel(row.systemBand)})`}
                            value={row.systemNormalized}
                          />
                          <MeterRow
                            label={`With profile (${bandLabel(row.personalizedBand)})`}
                            value={row.personalizedNormalized}
                          />
                        </div>
                        <p className="asm-break-meta">
                          Sensitivity {row.effectiveSensitivity}/5 · line{' '}
                          {index + 1} · rules v{row.personalizationRulesVersion}
                        </p>
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <EmptyState
                  title="No breakdown rows recorded"
                  description="This assessment carries no per-concept score lines."
                />
              )}
            </section>

            <footer className="asm-report-foot">
              <HelperNote>
                Scores are persisted at assessment time. Updating your privacy
                profile only affects future assessments.
              </HelperNote>
              <LinkButton
                to={ROUTES.assessments}
                variant="ghost"
                className="asm-btn asm-btn-ghost"
              >
                All assessments
              </LinkButton>
            </footer>
          </>
        ) : null}
      </PageContainer>
    </div>
  )
}
