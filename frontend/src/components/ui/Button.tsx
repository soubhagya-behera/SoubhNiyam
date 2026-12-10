import { Link } from 'react-router-dom'
import type { ComponentPropsWithoutRef, ReactNode } from 'react'
import { cn } from '../../lib/cn'

/**
 * Button variants.
 *  - `primary`   emerald CTA, the single strongest action
 *  - `secondary` flat outlined block
 *  - `ghost`     text-only, for tertiary actions
 *  - `danger`    outlined destructive action
 *
 * Motion comes from the shared `ix-*` interaction classes in
 * `styles/interactions.css`: lift, press, sweep, border illumination, focus
 * and disabled states are identical for buttons and router links.
 * Page-specific colour utilities still win over the component layer.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'

export interface ButtonProps extends ComponentPropsWithoutRef<'button'> {
  variant?: ButtonVariant
  /** Shows a busy state and blocks interaction. */
  isLoading?: boolean
  fullWidth?: boolean
  children: ReactNode
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'ix-primary ix-lift ix-sweep text-control',
  secondary: 'ix-secondary ix-lift text-ink text-control',
  ghost: 'ix-ghost text-ink-secondary hover:text-ink text-control',
  danger: 'ix-danger text-negative text-control',
}

const BASE_CLASSES =
  'ix-btn inline-flex min-h-11 items-center justify-center gap-2.5 rounded-[10px] border px-6 py-3 ' +
  'font-body text-control leading-6 tracking-[0.01em] disabled:opacity-50'

export function Button({
  variant = 'primary',
  isLoading = false,
  fullWidth = false,
  className,
  disabled,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled ?? isLoading}
      aria-busy={isLoading || undefined}
      className={cn(
        BASE_CLASSES,
        VARIANT_CLASSES[variant],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {isLoading ? <span className="ix-spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  )
}

export interface LinkButtonProps {
  to: string
  variant?: ButtonVariant
  fullWidth?: boolean
  className?: string
  /** Used by the mobile menus to dismiss the panel on navigation. */
  onClick?: () => void
  children: ReactNode
  'aria-label'?: string
}

/**
 * Router link styled as a button. Used instead of `<button>` whenever the
 * control changes location, so it is a real link for keyboard and
 * middle-click users.
 */
export function LinkButton({
  to,
  variant = 'primary',
  fullWidth = false,
  className,
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <Link
      to={to}
      className={cn(
        BASE_CLASSES,
        VARIANT_CLASSES[variant],
        fullWidth && 'w-full',
        className,
      )}
      {...rest}
    >
      {children}
    </Link>
  )
}
