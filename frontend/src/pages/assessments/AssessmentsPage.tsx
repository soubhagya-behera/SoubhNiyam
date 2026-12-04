import { ClipboardList, RefreshCw } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listImpactAssessments } from '../../api/impact'
import { listPolicies } from '../../api/policies'
import type { ImpactAssessmentSummary, ImpactBand, Policy } from '../../api/types'
import { assessmentDetailPath, policyDetailPath } from '../../app/routes'
import { PageContainer } from '../../components/layout/PageContainer'
import { ErrorState, SkeletonRows } from '../../components/ui/AsyncState'
import { Button, LinkButton } from '../../components/ui/Button'
import { HelperNote } from '../../components/ui/HelperNote'
import { StatusChip } from '../../components/ui/StatusChip'
import { useAsyncData } from '../../hooks/useAsyncData'
import { bandColor, bandLabel, formatDateTime } from '../../lib/format'
import {
  ASSESSMENT_POLICY_PAGE_SIZE,
  assessmentPolicyName,
  toAssessmentPolicyDirectory,
} from './assessmentPolicy'
import './assessments.css'
import './assessmentLedger.css'

function scorePercent(score: number): string {
  return `${Math.min(100, Math.max(0, score))}%`
}

function isElevated(band: ImpactBand): boolean {
  return band === 'HIGH' || band === 'CRITICAL'
}

/**
 * Personal impact assessments, newest first, from
 * `GET /api/v1/me/impact-assessments`.
 *
 * The page is a ledger, not a wall of cards: every recorded assessment is one
 * hairline-separated row with its persisted score, band, transition and date.
 * The overview figures are derived only from the rows already loaded for this
 * view, so they never imply a whole-account statistic.
 */
export function AssessmentsPage() {
  const assessments = useAsyncData<ImpactAssessmentSummary[]>(
    (signal) => listImpactAssessments({ page: 0, size: 20 }, signal),
    (data) => data.length === 0,
  )

  const policies = useAsyncData<Policy[]>(
    (signal) =>
      listPolicies({ page: 0, size: ASSESSMENT_POLICY_PAGE_SIZE }, signal),
    () => false,
  )
  const directory = toAssessmentPolicyDirectory(policies.data)
  const rows = assessments.data ?? []
  const highest = rows.reduce((max, row) => Math.max(max, row.aggregateScore), 0)
  const elevated = rows.filter((row) => isElevated(row.aggregateBand)).length
  const latest = rows[0]

  return (
    <div className="assessments-page">
      <PageContainer>
        <header className="asm-masthead">
          <div className="asm-masthead-copy">
            <p className="type-label asm-eyebrow">Assessments</p>
            <h1 className="type-section asm-title">Privacy impact, recorded</h1>
            <p className="type-body asm-lede">
              Every checked policy change keeps the score it received at the
              time it was observed. Newest first.
            </p>
          </div>
          <div className="asm-masthead-tools">
            <div className="asm-count">
              <span className="type-label">In this view</span>
              {assessments.status === 'success' ? (
                <p className="asm-count-value">
                  <strong className="tabular-nums">{rows.length}</strong>{' '}
                  <span>{rows.length === 1 ? 'assessment' : 'assessments'}</span>
                </p>
              ) : (
                <p className="asm-count-value asm-count-pending">—</p>
              )}
            </div>
            <Button
              variant="secondary"
              onClick={assessments.reload}
              disabled={assessments.status === 'loading'}
              aria-busy={assessments.status === 'loading' || undefined}
              className="asm-outline-btn"
            >
              <RefreshCw
                size={16}
                strokeWidth={1.8}
                aria-hidden="true"
                className={assessments.status === 'loading' ? 'animate-spin' : undefined}
              />
              Refresh
            </Button>
          </div>
        </header>

        {rows.length > 0 ? (
          <section className="asm-overview" aria-label="Assessment overview">
            <p className="type-label asm-overview-title">In this view</p>
            <dl className="asm-overview-grid">
              <div className="asm-overview-item">
                <dt>Recorded</dt>
                <dd className="tabular-nums">{rows.length}</dd>
              </div>
              <div className="asm-overview-item">
                <dt>Highest score</dt>
                <dd className="tabular-nums">{highest}<span>/ 100</span></dd>
              </div>
              <div className="asm-overview-item">
                <dt>Elevated impact</dt>
                <dd className="tabular-nums">{elevated}</dd>
              </div>
              <div className="asm-overview-item">
                <dt>Most recent</dt>
                <dd>
                  {latest ? (
                    <time dateTime={latest.createdAt}>
                      {formatDateTime(latest.createdAt)}
                    </time>
                  ) : null}
                </dd>
              </div>
            </dl>
          </section>
        ) : null}

        <section className="asm-ledger" aria-label="Assessment history">
          {rows.length > 0 ? (
            <div className="asm-ledger-head">
              <span>Policy and change</span>
              <span>Score</span>
              <span>Band</span>
              <span>Assessed</span>
              <span aria-hidden="true" />
            </div>
          ) : null}

          {assessments.isInitialLoading ? <SkeletonRows rows={5} /> : null}

          {assessments.status === 'error' && assessments.errorMessage ? (
            <ErrorState
              message={assessments.errorMessage}
              onRetry={assessments.reload}
            />
          ) : null}

          {assessments.isEmpty ? (
            <div className="asm-empty">
              <span className="asm-empty-icon" aria-hidden="true">
                <ClipboardList size={22} strokeWidth={1.6} />
              </span>
              <div className="asm-empty-copy">
                <h2 className="type-subheading">No assessments yet</h2>
                <p className="type-body">
                  Once a tracked policy is checked and changes, its privacy
                  impact is assessed and listed here.
                </p>
              </div>
            </div>
          ) : null}

          {rows.length > 0 ? (
            <ul className="asm-rows">
              {rows.map((assessment) => {
                const name = assessmentPolicyName(
                  directory,
                  assessment.policyId,
                  policies.isInitialLoading,
                )
                return (
                  <li className="asm-row" key={assessment.id}>
                    <div className="asm-row-policy">
                      {name.known ? (
                        <Link
                          to={assessmentDetailPath(assessment.id)}
                          className="asm-row-title"
                        >
                          {name.name}
                        </Link>
                      ) : (
                        <span className="asm-row-title asm-row-title-muted">
                          {name.name}
                        </span>
                      )}
                      <p className="asm-row-sub">
                        <span className="tabular-nums">
                          v{assessment.previousVersionNumber} → v
                          {assessment.versionNumber}
                        </span>
                        <span className="asm-sep" aria-hidden="true">·</span>
                        <span>{bandLabel(assessment.aggregateBand)} impact</span>
                      </p>
                    </div>

                    <div className="asm-row-score" data-label="Score">
                      <p className="asm-score-value tabular-nums">
                        <strong>{assessment.aggregateScore}</strong>
                        <span>/ 100</span>
                      </p>
                      <span className="asm-score-track" aria-hidden="true">
                        <span
                          className="asm-score-fill"
                          style={{ width: scorePercent(assessment.aggregateScore) }}
                        />
                      </span>
                    </div>

                    <div className="asm-row-band" data-label="Band">
                      <StatusChip
                        label={bandLabel(assessment.aggregateBand)}
                        tone={
                          assessment.aggregateBand === 'NONE' ? 'neutral' : 'accent'
                        }
                        className={`asm-chip ${bandColor(assessment.aggregateBand)}`}
                      />
                    </div>

                    <div className="asm-row-when" data-label="Assessed">
                      <time dateTime={assessment.createdAt}>
                        {formatDateTime(assessment.createdAt)}
                      </time>
                    </div>

                    <div className="asm-row-action">
                      <LinkButton
                        to={policyDetailPath(assessment.policyId)}
                        variant="ghost"
                        className="asm-btn asm-btn-ghost asm-policy-link"
                      >
                        View policy
                      </LinkButton>
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : null}
        </section>

        <footer className="asm-foot">
          <HelperNote className="asm-note">
            Scores follow the privacy profile recorded with each assessment.
            Updating your preferences only affects future assessments.
          </HelperNote>
        </footer>
      </PageContainer>
    </div>
  )
}
