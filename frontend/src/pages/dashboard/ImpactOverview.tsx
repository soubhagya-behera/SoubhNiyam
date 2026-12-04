import { bandColor, bandLabel } from '../../lib/format'
import type { AsyncState } from '../../hooks/useAsyncData'
import type { ImpactBand, ImpactSummary, Policy } from '../../api/types'
import './dashboard.css'

const BAND_ORDER: ImpactBand[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE']

/** Counts come straight from the impact summary's persisted band rows. */
export function bandCountOf(
  summary: ImpactSummary | null | undefined,
  band: ImpactBand,
): number {
  const row = summary?.assessmentsByBand.find((entry) => entry.band === band)
  return row?.count ?? 0
}

/**
 * Trailing severity distribution. It is the only chart on the page and every
 * bar is backed by an API count; with no assessments it says so plainly.
 */
export function ImpactOverview({
  policies,
  summary,
}: {
  policies: AsyncState<Policy[]>
  summary: AsyncState<ImpactSummary>
}) {
  const hasAssessments = (summary.data?.totalAssessments ?? 0) > 0
  const maxCount = Math.max(1, ...BAND_ORDER.map((band) => bandCountOf(summary.data, band)))

  return (
    <section
      className="ov-section"
      aria-label="Impact overview"
    >
      {hasAssessments ? (
        <div className="ov-section-head">
          <h2 className="type-subheading">Assessments by severity</h2>
          <p className="ov-section-note">
            {policies.isInitialLoading ? 'Loading…' : 'From recorded assessments'}
          </p>
        </div>
      ) : null}

      {summary.isInitialLoading ? null : hasAssessments ? (
        <dl className="ov-severity">
          {BAND_ORDER.map((band) => {
            const count = bandCountOf(summary.data, band)
            return (
              <div key={band}>
                <dt className={bandColor(band)}>{bandLabel(band)}</dt>
                <span className="ov-severity-track" aria-hidden="true">
                  <span
                    className="ov-severity-fill"
                    style={{ width: `${(count / maxCount) * 100}%` }}
                  />
                </span>
                <dd className="ov-severity-value tabular-nums">{count}</dd>
              </div>
            )
          })}
        </dl>
      ) : (
        <p className="ov-empty-note">
          No assessments yet — counts start once a tracked policy changes.
        </p>
      )}
    </section>
  )
}
