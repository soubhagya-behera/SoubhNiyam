import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  archivePolicy,
  getPolicyOverview,
  getVersionDiff,
  listPolicyChanges,
  listPolicyChecks,
  listPolicyVersions,
  reactivatePolicy,
  runPolicyCheck,
} from '../../api/policies'
import {
  EmptyState,
  ErrorState,
  SkeletonRows,
} from '../../components/ui/AsyncState'
import { Button } from '../../components/ui/Button'
import { PageContainer } from '../../components/layout/PageContainer'
import { MonitoringStatus } from '../../components/policy/MonitoringStatus'
import { StatusChip } from '../../components/ui/StatusChip'
import { useAsyncData } from '../../hooks/useAsyncData'
import type { PolicyOverviewState } from '../../hooks/usePolicyOverview'
import {
  bandColor,
  bandLabel,
  displayUrl,
  formatDateTime,
  nextCheckDisplay,
  statusLabel,
} from '../../lib/format'
import { ROUTES } from '../../app/routes'
import type {
  PolicyCheckResult,
  PolicyVersionDiff,
} from '../../api/types'
import {
  checkNowEnabled,
  latestAdjacentPair,
  lifecycleAction,
  sortVersionsNewestFirst,
  toLifecycleError,
  validateDiffPair,
} from './policyDetailHelpers'
import {
  ChangeRow,
  CheckResultFacts,
  CheckRow,
  DiffControls,
  DiffResult,
  LatestCheckPanel,
  PolicyFact,
  VersionRow,
} from './policyDetailSections'
import './policies.css'
import './policyDetail.css'

export {
  checkNowEnabled,
  checkOutcomeLabel,
  latestAdjacentPair,
  lifecycleAction,
  sortVersionsNewestFirst,
  toLifecycleError,
  validateDiffPair,
} from './policyDetailHelpers'

/**
 * Policy report: identity, current state, monitoring truth, check history,
 * version timeline, recorded changes and an adjacent-version comparison.
 * Every fact comes from the existing policy endpoints; no history is invented.
 */
export function PolicyDetailPage() {
  const { policyId } = useParams<{ policyId: string }>()
  const [isActing, setIsActing] = useState(false)
  const [isChecking, setIsChecking] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [checkResult, setCheckResult] = useState<PolicyCheckResult | null>(null)
  const [fromVersion, setFromVersion] = useState<number | null>(null)
  const [toVersion, setToVersion] = useState<number | null>(null)
  const [diffResult, setDiffResult] = useState<PolicyVersionDiff | null>(null)
  const [isDiffLoading, setIsDiffLoading] = useState(false)
  const [diffError, setDiffError] = useState<string | null>(null)

  const overview = useAsyncData(
    (signal) => getPolicyOverview(policyId ?? '', signal),
    () => false,
    { enabled: Boolean(policyId) },
  )
  const checks = useAsyncData(
    (signal) => listPolicyChecks(policyId ?? '', { page: 0, size: 10 }, signal),
    (data) => data.length === 0,
    { enabled: Boolean(policyId) },
  )
  const versions = useAsyncData(
    (signal) => listPolicyVersions(policyId ?? '', { page: 0, size: 10 }, signal),
    (data) => data.length === 0,
    { enabled: Boolean(policyId) },
  )
  const changes = useAsyncData(
    (signal) => listPolicyChanges(policyId ?? '', { page: 0, size: 10 }, signal),
    (data) => data.length === 0,
    { enabled: Boolean(policyId) },
  )

  const versionOptions = versions.data
    ? sortVersionsNewestFirst(versions.data)
    : []
  const defaultPair = latestAdjacentPair(versionOptions)
  const effectiveFrom = fromVersion ?? defaultPair?.from ?? null
  const effectiveTo = toVersion ?? defaultPair?.to ?? null
  const hasVersionsForDiff = versionOptions.length >= 2

  if (!policyId) {
    return (
      <div className="policies-page">
        <PageContainer>
          <EmptyState
            title="Policy not found"
            description="That policy reference is missing from the URL."
            action={
              <Link to={ROUTES.policies} className="inline-flex">
                <Button variant="secondary" className="pol-btn pol-outline">
                  Back to policies
                </Button>
              </Link>
            }
          />
        </PageContainer>
      </div>
    )
  }

  const data = overview.data
  const action = lifecycleAction(data?.status)
  const actionDisabled = isActing || overview.status === 'loading'
  const checkBusy = isChecking || overview.status === 'loading'

  const monitoringState: PolicyOverviewState = {
    status:
      overview.status === 'error'
        ? 'error'
        : overview.status === 'success'
          ? 'ready'
          : 'loading',
    overview: data,
    errorMessage: overview.errorMessage,
  }

  const fetchVersionDiff = async (from: number | null, to: number | null) => {
    const invalid = validateDiffPair(from, to)
    if (invalid || from === null || to === null) {
      setDiffError(invalid ?? 'Select two versions to compare.')
      return
    }
    setDiffError(null)
    setIsDiffLoading(true)
    try {
      const result = await getVersionDiff(policyId, from, to)
      setDiffResult(result)
    } catch (error) {
      setDiffResult(null)
      setDiffError(toLifecycleError(error))
    } finally {
      setIsDiffLoading(false)
    }
  }

  const runManualCheck = async () => {
    if (!checkNowEnabled(data?.status, checkBusy)) return
    setActionError(null)
    setIsChecking(true)
    try {
      const result = await runPolicyCheck(policyId)
      setCheckResult(result)
      overview.reload()
      checks.reload()
      versions.reload()
    } catch (error) {
      setActionError(toLifecycleError(error))
    } finally {
      setIsChecking(false)
    }
  }

  const runLifecycleAction = async () => {
    if (!action || actionDisabled) return
    setActionError(null)
    setIsActing(true)
    try {
      if (action === 'archive') await archivePolicy(policyId)
      else await reactivatePolicy(policyId)
      overview.reload()
    } catch (error) {
      setActionError(toLifecycleError(error))
    } finally {
      setIsActing(false)
    }
  }

  return (
    <div className="policies-page">
      <PageContainer>
        <nav className="pol-crumbs" aria-label="Breadcrumb">
          <Link to={ROUTES.policies} className="pol-crumb-link">
            Policies
          </Link>
          <span aria-hidden="true">/</span>
          <span>{data?.name ?? 'Policy detail'}</span>
        </nav>

        <header className="pol-detail-head">
          <div className="pol-detail-copy">
            <p className="type-label pol-eyebrow">Policy</p>
            <h1 className="type-section pol-detail-title">
              {data?.name ?? 'Policy detail'}
            </h1>
            {data?.url ? (
              <p className="pol-detail-source">{displayUrl(data.url)}</p>
            ) : null}
          </div>
          <div className="pol-detail-actions">
            {data?.status === 'ACTIVE' ? (
              <Button
                className="pol-btn pol-primary"
                onClick={() => void runManualCheck()}
                disabled={checkBusy}
                aria-busy={isChecking || undefined}
              >
                {isChecking ? 'Checking…' : 'Check now'}
              </Button>
            ) : null}
            {action === 'archive' ? (
              <Button
                className="pol-btn pol-danger"
                onClick={() => void runLifecycleAction()}
                disabled={actionDisabled}
              >
                {isActing ? 'Archiving…' : 'Archive'}
              </Button>
            ) : null}
            {action === 'reactivate' ? (
              <Button
                className="pol-btn pol-primary"
                onClick={() => void runLifecycleAction()}
                disabled={actionDisabled}
              >
                {isActing ? 'Reactivating…' : 'Reactivate'}
              </Button>
            ) : null}
            <Link to={ROUTES.policies}>
              <Button variant="secondary" className="pol-btn pol-outline">
                Back to policies
              </Button>
            </Link>
          </div>
        </header>

        {actionError ? (
          <div role="alert" className="pol-action-error">{actionError}</div>
        ) : null}
        {overview.isInitialLoading ? <SkeletonRows rows={3} /> : null}
        {overview.status === 'error' && overview.errorMessage ? (
          <ErrorState message={overview.errorMessage} onRetry={overview.reload} />
        ) : null}

        {data ? (
          <>
            <section className="pol-current" aria-label="Current state">
              <div>
                <p className="type-label pol-eyebrow">Current state</p>
                <dl className="pol-facts">
                  <PolicyFact label="Status">
                    <StatusChip
                      label={statusLabel(data.status)}
                      tone={data.status === 'ACTIVE' ? 'positive' : 'neutral'}
                      className="pol-chip"
                    />
                  </PolicyFact>
                  <PolicyFact label="Latest version">
                    {data.latestVersion
                      ? `v${data.latestVersion.versionNumber}`
                      : 'Not observed yet'}
                    {data.latestVersion ? (
                      <span className="pol-fact-foot">
                        <time dateTime={data.latestVersion.observedAt}>
                          {formatDateTime(data.latestVersion.observedAt)}
                        </time>
                      </span>
                    ) : null}
                  </PolicyFact>
                  <PolicyFact label="Privacy impact">
                    <span className={data.latestImpact ? bandColor(data.latestImpact.band) : undefined}>
                      {data.latestImpact
                        ? `${bandLabel(data.latestImpact.band)} (${data.latestImpact.aggregateScore})`
                        : 'Not assessed yet'}
                    </span>
                    {data.latestImpact ? (
                      <span className="pol-fact-foot">
                        Assessed:{' '}
                        {data.latestImpact.assessedAt ? (
                          <time dateTime={data.latestImpact.assessedAt}>
                            {formatDateTime(data.latestImpact.assessedAt)}
                          </time>
                        ) : (
                          '—'
                        )}
                      </span>
                    ) : null}
                  </PolicyFact>
                  <PolicyFact label="Next check">
                    {data.nextCheckAt ? (
                      <time dateTime={data.nextCheckAt}>
                        {nextCheckDisplay(data.nextCheckAt, data.status)}
                      </time>
                    ) : (
                      '—'
                    )}
                  </PolicyFact>
                </dl>
              </div>
              <div className="pol-monitor-panel">
                <p className="type-label pol-panel-label">Monitoring</p>
                <MonitoringStatus state={monitoringState} className="pol-monitor" />
              </div>
            </section>

            <section className="pol-report-section">
              <div className="pol-section-head">
                <h2 className="type-subheading">Latest check</h2>
                <p className="pol-section-count">
                  The most recent fetch attempt for this document.
                </p>
              </div>
              <LatestCheckPanel check={data.latestCheck} />
            </section>

            {checkResult ? (
              <section className="pol-report-section">
                <div className="pol-section-head">
                  <h2 className="type-subheading">Check result</h2>
                  <p className="pol-section-count">
                    The terminal outcome of the manual check just run.
                  </p>
                </div>
                <CheckResultFacts result={checkResult} />
              </section>
            ) : null}

            <section className="pol-report-section">
              <div className="pol-section-head">
                <h2 className="type-subheading">Check history</h2>
                <Button
                  variant="secondary"
                  className="pol-btn pol-outline"
                  onClick={checks.reload}
                  disabled={checks.status === 'loading'}
                >
                  Refresh
                </Button>
              </div>
              {checks.isInitialLoading ? <SkeletonRows rows={3} /> : null}
              {checks.status === 'error' && checks.errorMessage ? (
                <ErrorState message={checks.errorMessage} onRetry={checks.reload} />
              ) : null}
              {checks.isEmpty ? (
                <p className="pol-inline-empty">
                  No checks recorded yet. Run a manual check or wait for the next
                  scheduled check.
                </p>
              ) : null}
              {checks.data && checks.data.length > 0 ? (
                <ul className="pol-record-list">
                  {checks.data.map((entry) => (
                    <CheckRow key={entry.id} entry={entry} />
                  ))}
                </ul>
              ) : null}
            </section>

            <section className="pol-report-section">
              <div className="pol-section-head">
                <h2 className="type-subheading">Versions</h2>
                <Button
                  variant="secondary"
                  className="pol-btn pol-outline"
                  onClick={versions.reload}
                  disabled={versions.status === 'loading'}
                >
                  Refresh
                </Button>
              </div>
              {versions.isInitialLoading ? <SkeletonRows rows={3} /> : null}
              {versions.status === 'error' && versions.errorMessage ? (
                <ErrorState message={versions.errorMessage} onRetry={versions.reload} />
              ) : null}
              {versions.isEmpty ? (
                <p className="pol-inline-empty">
                  No versions observed yet. The first check records a snapshot.
                </p>
              ) : null}
              {versionOptions.length > 0 ? (
                <ol className="pol-record-list pol-version-list">
                  {versionOptions.map((version) => (
                    <VersionRow key={version.id} version={version} />
                  ))}
                </ol>
              ) : null}
            </section>

            <section className="pol-report-section">
              <div className="pol-section-head">
                <h2 className="type-subheading">Changes</h2>
                <Button
                  variant="secondary"
                  className="pol-btn pol-outline"
                  onClick={changes.reload}
                  disabled={changes.status === 'loading'}
                >
                  Refresh
                </Button>
              </div>
              {changes.isInitialLoading ? <SkeletonRows rows={3} /> : null}
              {changes.status === 'error' && changes.errorMessage ? (
                <ErrorState message={changes.errorMessage} onRetry={changes.reload} />
              ) : null}
              {changes.isEmpty ? (
                <p className="pol-inline-empty">
                  No changes recorded yet. Differences appear when snapshots differ.
                </p>
              ) : null}
              {changes.data && changes.data.length > 0 ? (
                <ul className="pol-record-list">
                  {changes.data.map((change) => (
                    <ChangeRow key={change.id} change={change} />
                  ))}
                </ul>
              ) : null}
            </section>

            <section className="pol-report-section">
              <div className="pol-section-head">
                <h2 className="type-subheading">Version diff</h2>
                <p className="pol-section-count">Compare two adjacent snapshots.</p>
              </div>
              {versions.isInitialLoading ? <SkeletonRows rows={2} /> : null}
              {versions.status === 'error' && versions.errorMessage ? (
                <ErrorState message={versions.errorMessage} onRetry={versions.reload} />
              ) : null}
              {versions.status === 'success' && !hasVersionsForDiff ? (
                <p className="pol-inline-empty">
                  Not enough versions yet. Record at least two snapshots to compare.
                </p>
              ) : null}
              {hasVersionsForDiff ? (
                <DiffControls
                  from={effectiveFrom}
                  to={effectiveTo}
                  options={versionOptions}
                  loading={isDiffLoading}
                  onFromChange={setFromVersion}
                  onToChange={setToVersion}
                  onShow={() => void fetchVersionDiff(effectiveFrom, effectiveTo)}
                />
              ) : null}
              {diffError ? (
                <div className="pol-action-error">
                  <ErrorState
                    message={diffError}
                    onRetry={() => void fetchVersionDiff(effectiveFrom, effectiveTo)}
                  />
                </div>
              ) : null}
              {diffResult ? <DiffResult result={diffResult} /> : null}
            </section>
          </>
        ) : null}
      </PageContainer>
    </div>
  )
}
