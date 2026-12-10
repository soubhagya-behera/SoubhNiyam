import { Link } from 'react-router-dom'
import { useAuth } from '../../auth/AuthContext'
import { ROUTES } from '../../app/routes'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { useMobileMenu } from '../../hooks/useMobileMenu'
import { BrandMark } from './BrandMark'
import { MenuTrigger } from './MenuTrigger'
import { NavLinkItem, PRIMARY_NAV } from './NavLinkItem'

const PANEL_ID = 'mobile-navigation'

/**
 * Sticky application navigation.
 *
 * Desktop (>= 1024px) shows the full horizontal nav with the user area. Below
 * that it collapses behind an accessible menu button. The mobile panel is a
 * real `<nav>` with `aria-expanded`/`aria-controls`; Escape handling, focus
 * restoration, and the body-scroll lock live in `useMobileMenu`, shared with
 * the public header so the two cannot drift apart. Motion is transform/opacity
 * only, and reduced motion is handled globally in `styles/index.css`.
 */
export function AppNavigation() {
  const isDesktop = useMediaQuery('(min-width: 1024px)')
  const { isOpen, toggle, close, triggerRef } = useMobileMenu(isDesktop)
  const { email, signOut } = useAuth()

  return (
    <header className="sticky top-0 z-50 border-b border-line bg-base/95 backdrop-blur-sm">
      <div className="shell-frame">
        <div className="flex h-16 items-center justify-between gap-3 md:h-20 lg:h-16 xl:gap-4">
          <Link
            to={ROUTES.app}
            className="ix-link flex min-h-11 shrink-0 items-center"
            aria-label="SoubhNiyam — Overview"
          >
            <BrandMark />
          </Link>

          {/* Desktop navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-0 lg:flex xl:gap-1">
            {PRIMARY_NAV.map((item) => (
              <NavLinkItem key={item.to} {...item} />
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-3 lg:flex xl:gap-4">
            {email ? (
              <span
                className="hidden max-w-[140px] truncate font-body text-base text-ink-muted xl:inline"
                title={email}
              >
                {email}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => void signOut()}
              className="ix-btn ix-lift inline-flex min-h-11 items-center border border-line-strong px-4 font-body text-base text-ink transition-colors duration-150 ease-standard hover:border-ink hover:bg-surface lg:px-3 xl:px-4"
            >
              Logout
            </button>
          </div>

          {/* Mobile menu trigger */}
          <MenuTrigger
            isOpen={isOpen}
            onToggle={toggle}
            controlsId={PANEL_ID}
            buttonRef={triggerRef}
          />
        </div>
      </div>

      {/* Mobile navigation panel */}
      <div
        id={PANEL_ID}
        hidden={!isOpen}
        className="border-t border-line bg-base lg:hidden"
      >
        <nav aria-label="Primary (mobile)" className="shell-frame py-4">
          <ul className="flex flex-col">
            {PRIMARY_NAV.map((item) => (
              <li key={item.to} className="border-b border-line last:border-b-0">
                <NavLinkItem
                  {...item}
                  onNavigate={close}
                  className="w-full px-0 py-4"
                />
              </li>
            ))}
          </ul>

          <div className="mt-6 flex flex-col gap-3">
            {email ? (
              <p className="truncate font-body text-base text-ink-muted">
                {email}
              </p>
            ) : null}
            <button
              type="button"
              onClick={() => {
                close()
                void signOut()
              }}
              className="ix-btn ix-lift inline-flex min-h-11 w-full items-center justify-center border border-line-strong font-body text-base text-ink transition-colors duration-150 ease-standard hover:border-ink"
            >
              Logout
            </button>
          </div>
        </nav>
      </div>
    </header>
  )
}
