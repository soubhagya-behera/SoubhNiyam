import { useMemo, useState } from 'react'
import { FileText, RefreshCw, Search } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { listPolicies } from '../../api/policies'
import { PageContainer } from '../../components/layout/PageContainer'
import { MonitoringStatus } from '../../components/policy/MonitoringStatus'
import { ErrorState, SkeletonRows } from '../../components/ui/AsyncState'
import { Button } from '../../components/ui/Button'
import { HelperNote } from '../../components/ui/HelperNote'
import { StatusChip } from '../../components/ui/StatusChip'
import { useAsyncData } from '../../hooks/useAsyncData'
import {
  overviewStateNeedsAttention,
  usePolicyOverviewMap,
} from '../../hooks/usePolicyOverview'
import {
  monitoringNeedsAttention,
  monitoringState,
} from '../../lib/monitoring'
import { displayUrl, formatDateTime, statusLabel } from '../../lib/format'
import type { Policy } from '../../api/types'
import { policyDetailPath } from '../../app/routes'
import { AddPolicyForm } from './AddPolicyForm'
import { PolicyTable } from './PolicyTable'
import './policies.css'
import './policyDirectory.css'

type StatusFilter = 'ALL' | 'ACTIVE' | 'ARCHIVED'
type SortBy = 'updated' | 'name' | 'status'

/**
 * Policy directory, sourced from `GET /api/v1/policies`.
 *
 * Search, status filtering and sorting operate only on the policies already
 * loaded for this view; they never invent records or issue new requests.
 * The add form is driven by `?add=1`, so header, empty-state and deep links
 * all share one state.
 */
export function PoliciesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const isFormOpen = searchParams.get('add') === '1'
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [sortBy, setSortBy] = useState<SortBy>('updated')

  const openForm = () => setSearchParams({ add: '1' })
  const closeForm = () => setSearchParams({})

  const policies = useAsyncData<Policy[]>(
    (signal) => listPolicies({ page: 0, size: 50 }, signal),
    (data) => data.length === 0,
  )

  const ids = policies.data?.map((policy) => policy.id) ?? []
  const overviews = usePolicyOverviewMap(ids)
  const all = policies.data ?? []

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const filtered = all.filter((policy) => {
      const matchesQuery =
        !needle ||
        policy.name.toLowerCase().includes(needle) ||
        policy.url.toLowerCase().includes(needle)
      const matchesStatus =
        statusFilter === 'ALL' || policy.status === statusFilter
      return matchesQuery && matchesStatus
    })
    return [...filtered].sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name)
      if (sortBy === 'status') {
        return (
          a.status.localeCompare(b.status) ||
          b.updatedAt.localeCompare(a.updatedAt)
        )
      }
      return b.updatedAt.localeCompare(a.updatedAt)
    })
  }, [all, query, statusFilter, sortBy])

  const activeCount = all.filter((policy) => policy.status === 'ACTIVE').length
  const archivedCount = all.filter((policy) => policy.status === 'ARCHIVED').length
  const attentionCount = all.filter((policy) =>
    overviewStateNeedsAttention(overviews.map[policy.id], (overview) =>
      monitoringNeedsAttention(monitoringState(overview)),
    ),
  ).length

  return (
    <div className="policies-page">
      <PageContainer>
        <header className="pol-masthead">
          <div className="pol-masthead-copy">
            <p className="type-label pol-eyebrow">Policies</p>
            <h1 className="type-section pol-title">Tracked policy documents</h1>
            <p className="type-body pol-lede">
              Every URL this engine watches. Each document is checked on a
              schedule and its changes are assessed for privacy impact.
            </p>
          </div>
          <Button
            className={`pol-btn ${isFormOpen ? 'pol-outline' : 'pol-primary'}`}
            variant={isFormOpen ? 'secondary' : 'primary'}
            onClick={isFormOpen ? closeForm : openForm}
          >
            {isFormOpen ? 'Close form' : 'Add Policy'}
          </Button>
        </header>

        {policies.status === 'success' && all.length > 0 ? (
          <section className="pol-overview" aria-label="Policy overview">
            <dl className="pol-overview-grid">
              <div className="pol-overview-item">
                <dt>Tracked</dt>
                <dd className="tabular-nums">{all.length}</dd>
              </div>
              <div className="pol-overview-item">
                <dt>Active</dt>
                <dd className="tabular-nums">{activeCount}</dd>
              </div>
              <div className="pol-overview-item">
                <dt>Archived</dt>
                <dd className="tabular-nums">{archivedCount}</dd>
              </div>
              <div className="pol-overview-item pol-overview-attention">
                <dt>Needs attention</dt>
                <dd className="tabular-nums">{attentionCount}</dd>
              </div>
            </dl>
          </section>
        ) : null}

        {isFormOpen ? (
          <section className="pol-form-section" aria-label="Add a policy">
            <h2 className="type-subheading">Add a policy</h2>
            <p className="pol-form-note type-body">
              Give the engine a document URL to watch.
            </p>
            <AddPolicyForm
              onCreated={() => {
                policies.reload()
              }}
            />
          </section>
        ) : null}

        <section className="pol-directory" aria-label="Policy directory">
          <div className="pol-section-head">
            <h2 className="type-subheading">Your policies</h2>
            <p className="pol-section-count">
              {policies.data
                ? `${visible.length} of ${all.length} shown`
                : 'Loading your tracked policies.'}
            </p>
          </div>

          {!policies.isEmpty ? (
            <div className="pol-toolbar">
              <div className="pol-search">
                <Search size={16} strokeWidth={1.8} aria-hidden="true" />
                <input
                  type="search"
                  className="pol-search-input"
                  aria-label="Search policies"
                  placeholder="Search by name or URL"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <select
                className="pol-select"
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(event) =>
                  setStatusFilter(event.target.value as StatusFilter)
                }
              >
                <option value="ALL">All statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="ARCHIVED">Archived</option>
              </select>
              <select
                className="pol-select"
                aria-label="Sort policies"
                value={sortBy}
                onChange={(event) => setSortBy(event.target.value as SortBy)}
              >
                <option value="updated">Recently updated</option>
                <option value="name">Name A–Z</option>
                <option value="status">Status</option>
              </select>
              <Button
                variant="secondary"
                className="pol-btn pol-outline"
                onClick={() => {
                  policies.reload()
                  overviews.reload()
                }}
                disabled={policies.status === 'loading'}
                aria-busy={policies.status === 'loading' || undefined}
              >
                <RefreshCw size={16} strokeWidth={1.8} aria-hidden="true" />
                Refresh
              </Button>
            </div>
          ) : null}

          {policies.isInitialLoading ? <SkeletonRows rows={3} /> : null}

          {policies.status === 'error' && policies.errorMessage ? (
            <ErrorState
              message={policies.errorMessage}
              onRetry={policies.reload}
            />
          ) : null}

          {policies.isEmpty ? (
            <div className="pol-empty">
              <span className="pol-empty-icon" aria-hidden="true">
                <FileText size={22} strokeWidth={1.6} />
              </span>
              <div>
                <h2 className="type-subheading">No policies tracked yet</h2>
                <p>
                  Add the URL of a policy document you want to track. The
                  engine will watch it for changes and assess the privacy
                  impact of each new version.
                </p>
                <Button className="pol-btn pol-primary" onClick={openForm}>
                  Add your first policy
                </Button>
              </div>
            </div>
          ) : null}

          {policies.data && all.length > 0 && visible.length === 0 ? (
            <p className="pol-inline-empty">
              No policies match the current search and filters.
            </p>
          ) : null}

          {visible.length > 0 ? (
            <>
              <div className="hidden md:block">
                <PolicyTable policies={visible} overviewMap={overviews.map} />
              </div>
              <ul className="pol-mobile-list md:hidden">
                {visible.map((policy) => (
                  <li className="pol-mobile-row" key={policy.id}>
                    <div className="pol-mobile-head">
                      <div className="pol-mobile-name">
                        <Link
                          to={policyDetailPath(policy.id)}
                          className="pol-table-name"
                        >
                          {policy.name}
                        </Link>
                        <span className="pol-table-url" title={policy.url}>
                          {displayUrl(policy.url)}
                        </span>
                      </div>
                      <StatusChip
                        label={statusLabel(policy.status)}
                        tone={policy.status === 'ACTIVE' ? 'positive' : 'neutral'}
                        className="pol-chip"
                      />
                    </div>
                    <div className="pol-mobile-facts">
                      <div className="pol-mobile-fact">
                        <span>Updated</span>
                        <time dateTime={policy.updatedAt}>
                          {formatDateTime(policy.updatedAt)}
                        </time>
                      </div>
                      <div className="pol-mobile-fact">
                        <span>Monitoring</span>
                        <MonitoringStatus
                          state={overviews.map[policy.id]}
                          stacked
                        />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>

        <footer className="pol-foot-note">
          <HelperNote className="pol-note">
            Monitoring states come from the last recorded check for each
            policy. Updating a document only affects future assessments.
          </HelperNote>
        </footer>
      </PageContainer>
    </div>
  )
}
