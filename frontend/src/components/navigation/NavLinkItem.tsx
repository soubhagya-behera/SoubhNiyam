import { NavLink } from 'react-router-dom'
import {
  ClipboardList,
  FileText,
  Gauge,
  History,
  Lightbulb,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react'
import type { RoutePath } from '../../app/routes'
import { cn } from '../../lib/cn'

/**
 * Primary navigation definition.
 *
 * All six product sections live here, each with its own icon so the
 * destinations are recognisable at a glance on every breakpoint. The
 * underline treatment mirrors the reference: a 3px bar that scales in
 * from one edge on hover and focus, over a soft accent block wash.
 */
export interface NavItem {
  to: RoutePath
  label: string
  icon: LucideIcon
}

export const PRIMARY_NAV: readonly NavItem[] = [
  { to: '/app', label: 'Overview', icon: Gauge },
  { to: '/app/policies', label: 'Policies', icon: FileText },
  { to: '/app/assessments', label: 'Assessments', icon: ClipboardList },
  { to: '/app/recommendations', label: 'Recommendations', icon: Lightbulb },
  { to: '/app/privacy', label: 'Privacy Profile', icon: ShieldCheck },
  { to: '/app/activity', label: 'Activity', icon: History },
]

export function NavLinkItem({
  to,
  label,
  icon: Icon,
  className,
  onNavigate,
}: NavItem & { className?: string; onNavigate?: () => void }) {
  return (
    <NavLink
      to={to}
      end={to === '/app'}
      onClick={onNavigate}
      className={({ isActive }) =>
        cn(
          'ix-nav group relative inline-flex min-h-11 items-center gap-2 whitespace-nowrap px-3 py-2 lg:gap-1 lg:px-1 lg:text-sm xl:gap-1.5 xl:px-2 xl:text-control',
          'font-body text-base leading-6 tracking-[0.01em]',
          'transition-colors duration-150 ease-standard',
          isActive ? 'text-ink' : 'text-ink-muted hover:text-ink',
          className,
        )
      }
    >
      {({ isActive }) => (
        <>
          {/* Soft wash behind the label, scaling in from the right. */}
          <span
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute -left-1 -top-1 h-[calc(100%+8px)] w-[calc(100%+8px)] origin-right scale-x-0',
              'bg-accent/25 transition-transform duration-300 ease-global',
              'group-hover:origin-left group-hover:scale-x-100',
              'group-focus-visible:origin-left group-focus-visible:scale-x-100',
              isActive && 'scale-x-100',
            )}
          />
          <Icon
            size={16}
            strokeWidth={1.8}
            aria-hidden="true"
            className={cn(
              'ix-nav-icon relative z-[1] shrink-0 transition-colors duration-150 ease-standard',
              isActive ? 'text-accent' : 'text-ink-ghost group-hover:text-ink-muted',
            )}
          />
          <span className="relative z-[1] px-1">{label}</span>
          {/* 3px active/hover underline, matching the reference bar. */}
          <span
            aria-hidden="true"
            className={cn(
              'absolute bottom-0 left-0 h-[3px] w-full origin-bottom scale-y-0 bg-accent',
              'transition-transform duration-300 ease-global',
              'group-hover:scale-y-100 group-focus-visible:scale-y-100',
              isActive && 'scale-y-100',
            )}
          />
        </>
      )}
    </NavLink>
  )
}
