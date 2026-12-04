import type { ReactNode } from 'react'
import type {
  PolicyChangeRecord,
  PolicyCheckHistoryEntry,
  PolicyCheckResult,
  PolicyVersionDiff,
  PolicyVersionSummary,
} from '../../api/types'
import {
  changeTypeLabel,
  formatBytes,
  formatDateTime,
  formatDurationMs,
} from '../../lib/format'
import { Button } from '../../components/ui/Button'
import { checkOutcomeLabel } from './policyDetailHelpers'

type DiffChange = PolicyVersionDiff['changes'][number]

/** One labelled metadata cell used by the report header and current state. */
export function PolicyFact({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="pol-fact">
      <dt className="pol-fact-label">{label}</dt>
      <dd className="pol-fact-value">{children}</dd>
    </div>
  )
}

/** A recorded fetch attempt, newest first. */
export function CheckRow({ entry }: { entry: PolicyCheckHistoryEntry }) {
  return (
    <li className="pol-record">
      <div className="pol-record-top">
        <strong className="pol-record-title">{entry.status}</strong>
        <span className="pol-record-meta">
          Attempt {entry.attemptNumber} · {entry.trigger}
        </span>
        {entry.httpStatus ? (
          <span className="pol-record-meta">HTTP {entry.httpStatus}</span>
        ) : null}
        {entry.failureKind ? (
          <span className="pol-record-meta">{entry.failureKind}</span>
        ) : null}
      </div>
      <p className="pol-record-foot">
        <time dateTime={entry.startedAt}>{formatDateTime(entry.startedAt)}</time>
        {entry.completedAt ? (
          <>
            {' → '}
            <time dateTime={entry.completedAt}>
              {formatDateTime(entry.completedAt)}
            </time>
          </>
        ) : (
          ' · In progress'
        )}
        {' · '}
        {formatBytes(entry.bytesFetched)}
        {' · '}
        {formatDurationMs(entry.durationMs)}
      </p>
      {entry.errorMessage ? (
        <p className="pol-record-error">{entry.errorMessage}</p>
      ) : null}
    </li>
  )
}

/** One observed snapshot in the version timeline. */
export function VersionRow({ version }: { version: PolicyVersionSummary }) {
  return (
    <li className="pol-record pol-version">
      <div className="pol-record-top">
        <strong className="pol-version-number">v{version.versionNumber}</strong>
        <time className="pol-record-meta" dateTime={version.observedAt}>
          {formatDateTime(version.observedAt)}
        </time>
      </div>
      <p className="pol-version-hash">{version.contentHash}</p>
    </li>
  )
}

function ChangeText({ change }: { change: DiffChange }) {
  return (
    <>
      {change.oldText ? (
        <p className="pol-change-line">
          <span className="pol-change-label">Removed: </span>
          {change.oldText}
        </p>
      ) : null}
      {change.newText ? (
        <p className="pol-change-line pol-change-added">
          <span className="pol-change-label">Added: </span>
          {change.newText}
        </p>
      ) : null}
    </>
  )
}

/** A recorded difference between successive snapshots. */
export function ChangeRow({ change }: { change: PolicyChangeRecord }) {
  return (
    <li className="pol-record">
      <div className="pol-record-top">
        <strong className="pol-record-title">
          {changeTypeLabel(change.changeType)}
        </strong>
        <span className="pol-record-meta">
          v{change.versionNumber} · position {change.changeOrder}
        </span>
      </div>
      <ChangeText change={change} />
    </li>
  )
}

/** The same change facts, presented inside an explicit version comparison. */
export function DiffRow({ change }: { change: DiffChange }) {
  return (
    <li className="pol-record">
      <div className="pol-record-top">
        <strong className="pol-record-title">
          {changeTypeLabel(change.changeType)}
        </strong>
        <span className="pol-record-meta">
          v{change.versionNumber} · position {change.changeOrder}
        </span>
      </div>
      <ChangeText change={change} />
    </li>
  )
}

type LatestCheck = Pick<
  PolicyCheckHistoryEntry,
  'status' | 'attemptNumber' | 'trigger' | 'httpStatus' | 'startedAt'
>

/** The most recent fetch attempt, or an honest absence of one. */
export function LatestCheckPanel({
  check,
}: {
  check: LatestCheck | null
}) {
  if (!check) {
    return (
      <p className="pol-inline-empty">
        No checks recorded. This policy has not been checked yet.
      </p>
    )
  }
  return (
    <div className="pol-latest-check">
      <div className="pol-record-top">
        <strong className="pol-record-title">{check.status}</strong>
        <span className="pol-record-meta">
          Attempt {check.attemptNumber} · {check.trigger}
        </span>
        {check.httpStatus ? (
          <span className="pol-record-meta">HTTP {check.httpStatus}</span>
        ) : null}
      </div>
      <p className="pol-record-foot">
        <time dateTime={check.startedAt}>{formatDateTime(check.startedAt)}</time>
      </p>
    </div>
  )
}

/** Outcome of a manual check just run, using the persisted result fields. */
export function CheckResultFacts({ result }: { result: PolicyCheckResult }) {
  return (
    <dl className="pol-facts">
      <PolicyFact label="Outcome">{checkOutcomeLabel(result.outcome)}</PolicyFact>
      <PolicyFact label="Version">
        v{result.versionNumber}
        <span className="pol-fact-foot">
          {result.changeCount} {result.changeCount === 1 ? 'change' : 'changes'}
        </span>
      </PolicyFact>
      <PolicyFact label="Attempt">{result.attemptStatus}</PolicyFact>
    </dl>
  )
}

/** Adjacent-version selectors and the action that requests their diff. */
export function DiffControls({
  from,
  to,
  options,
  loading,
  onFromChange,
  onToChange,
  onShow,
}: {
  from: number | null
  to: number | null
  options: PolicyVersionSummary[]
  loading: boolean
  onFromChange(value: number): void
  onToChange(value: number): void
  onShow(): void
}) {
  return (
    <div className="pol-diff-controls">
      <div>
        <label className="pol-control-label" htmlFor="pol-diff-from">
          From version
        </label>
        <select
          id="pol-diff-from"
          className="pol-select"
          value={from ?? ''}
          onChange={(event) => onFromChange(Number(event.target.value))}
          disabled={loading}
        >
          {options.map((version) => (
            <option key={version.id} value={version.versionNumber}>
              v{version.versionNumber}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="pol-control-label" htmlFor="pol-diff-to">
          To version
        </label>
        <select
          id="pol-diff-to"
          className="pol-select"
          value={to ?? ''}
          onChange={(event) => onToChange(Number(event.target.value))}
          disabled={loading}
        >
          {options.map((version) => (
            <option key={version.id} value={version.versionNumber}>
              v{version.versionNumber}
            </option>
          ))}
        </select>
      </div>
      <Button className="pol-btn pol-primary" onClick={onShow} disabled={loading}>
        {loading ? 'Loading diff…' : 'Show diff'}
      </Button>
    </div>
  )
}

/** The persisted changes for one adjacent transition. */
export function DiffResult({ result }: { result: PolicyVersionDiff }) {
  return (
    <div className="pol-diff-result">
      <p className="pol-diff-title">
        v{result.fromVersion} → v{result.toVersion}
      </p>
      <p className="pol-section-count">
        {result.changes.length} {result.changes.length === 1 ? 'change' : 'changes'}
      </p>
      {result.changes.length > 0 ? (
        <ul className="pol-record-list">
          {result.changes.map((change) => (
            <DiffRow key={change.id} change={change} />
          ))}
        </ul>
      ) : (
        <p className="pol-inline-empty">
          The two snapshots produced no recorded changes.
        </p>
      )}
    </div>
  )
}
