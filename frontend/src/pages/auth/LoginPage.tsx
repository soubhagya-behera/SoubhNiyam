import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { MotionConfig, motion } from 'framer-motion'
import type { Variants } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
} from 'lucide-react'
import { isApiError, toErrorMessage } from '../../api/errors'
import { useAuth } from '../../auth/AuthContext'
import { BrandMark } from '../../components/navigation/BrandMark'
import { ROUTES } from '../../app/routes'
import { cn } from '../../lib/cn'
import './login.css'
import './login-form.css'
import './login-motion.css'

/** Where to return after a successful sign-in, defaulting to the overview. */
function resolveRedirect(state: unknown): string {
  if (
    state &&
    typeof state === 'object' &&
    'from' in state &&
    typeof (state as { from: unknown }).from === 'string'
  ) {
    const from = (state as { from: string }).from
    return from.startsWith('/app') ? from : ROUTES.app
  }
  return ROUTES.app
}

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1]

const storyItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  shown: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE },
  },
}

const storyStagger: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } },
}

const panelStagger: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.07, delayChildren: 0.12 } },
}

const panelItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  shown: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, ease: EASE },
  },
}

/**
 * Non-interactive background layer: dot grids, circuit traces, emerald
 * connection nodes and a restrained signal sweep. All animation is CSS,
 * so reduced-motion preferences are honoured by the global stylesheet.
 */
function LoginBackdrop() {
  return (
    <div className="log-backdrop" aria-hidden="true">
      <div className="log-grid-dots log-grid-dots--top" />
      <div className="log-grid-dots log-grid-dots--left" />
      <div className="log-grid-dots log-grid-dots--right" />
      <svg
        className="log-circuits"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <path className="log-trace" d="M500 278 L604 216 L718 216 L758 176" />
        <path className="log-trace" d="M548 332 L632 332 L730 398 L860 398" />
        <path className="log-trace" d="M690 452 L766 452 L820 506 L940 506" />
        <path className="log-trace" d="M60 762 L176 762 L226 712 L340 712" />
        <path className="log-trace" d="M286 806 L470 806 L518 758 L648 758" />
        <path className="log-trace log-trace--flow" d="M500 278 L604 216 L718 216 L758 176" />
        <path className="log-trace log-trace--flow" d="M690 452 L766 452 L820 506 L940 506" />
        <circle className="log-node" cx="718" cy="216" r="2.5" />
        <circle className="log-node log-node--delay" cx="766" cy="452" r="2.5" />
        <circle className="log-node log-node--late" cx="226" cy="712" r="2.5" />
      </svg>
      <div className="log-scanline" />
    </div>
  )
}

export function LoginPage() {
  const { signIn, status } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const registrationState = location.state as
    | { registrationSuccess?: boolean; email?: string }
    | null
  const registrationMessage =
    registrationState?.registrationSuccess === true
      ? 'Account created successfully. Please sign in.'
      : null
  const [email, setEmail] = useState(() =>
    typeof registrationState?.email === 'string' ? registrationState.email : '',
  )
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const emailId = useId()
  const passwordId = useId()
  const emailErrorId = `${emailId}-error`
  const passwordErrorId = `${passwordId}-error`

  if (status === 'authenticated') {
    return <Navigate to={resolveRedirect(location.state)} replace />
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setFieldErrors({})
    setIsSubmitting(true)
    try {
      await signIn(email.trim(), password)
      navigate(resolveRedirect(location.state), { replace: true })
    } catch (error) {
      if (isApiError(error)) {
        setFieldErrors(error.fieldErrors)
      }
      setFormError(
        isApiError(error) && error.status === 401
          ? 'That email and password combination is not recognised.'
          : toErrorMessage(error),
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="log">
        <LoginBackdrop />

        <header className="log-header">
          <div className="shell-frame log-header-inner">
            <Link
              to={ROUTES.home}
              className="log-brand"
              aria-label="SoubhNiyam home"
            >
              <BrandMark />
              <span className="log-brand-dot" aria-hidden="true" />
            </Link>
            <div className="log-header-right">
              <p className="log-header-meta">
                SYSTEM ACCESS
                <span className="log-header-slash">/</span>
                SECURE GATEWAY
              </p>
              <span className="log-header-divider" aria-hidden="true" />
              <Link to={ROUTES.home} className="log-back ix-link">
                <ArrowLeft size={16} aria-hidden="true" />
                Back to overview
              </Link>
            </div>
          </div>
        </header>

        <main className="log-main">
          <div className="shell-frame">
            <div className="log-grid">
              <motion.section
                className="log-left"
                aria-labelledby="log-title"
                initial="hidden"
                animate="shown"
                variants={storyStagger}
              >
                <motion.p className="log-eyebrow" variants={storyItem}>
                  POLICY CHANGE INTELLIGENCE
                  <span className="log-eyebrow-slash">/</span>
                  <span className="log-eyebrow-node">NODE 01</span>
                </motion.p>

                <h1 id="log-title" className="log-title">
                  <span className="log-title-line">Your policies.</span>
                  <span className="log-title-line">Your signal.</span>
                  <span className="log-title-line log-title-accent">
                    Your control.
                  </span>
                </h1>

                <motion.p className="log-lede" variants={storyItem}>
                  Return to your workspace to monitor policy changes, impact
                  assessments and audit trails.
                </motion.p>

                <motion.div
                  className="log-status-strip"
                  variants={storyItem}
                  aria-label="Session security status"
                >
                  <span className="log-terminal" aria-hidden="true">
                    <span className="log-terminal-prompt">&gt;_</span>
                    <span className="log-terminal-cursor" />
                  </span>
                  <span className="log-status-divider" aria-hidden="true" />
                  <span className="log-status-label">SECURE SESSION</span>
                  <span className="log-status-divider" aria-hidden="true" />
                  <span className="log-status-live">
                    <span className="log-status-dot" aria-hidden="true" />
                    ENCRYPTION ACTIVE
                  </span>
                  <span className="log-status-divider" aria-hidden="true" />
                  <svg
                    className="log-signal"
                    viewBox="0 0 118 24"
                    preserveAspectRatio="none"
                    focusable="false"
                    aria-hidden="true"
                  >
                    <polyline points="0,15 12,15 20,9 28,19 38,4 48,15 60,15 68,10 76,17 86,6 96,15 118,15" />
                  </svg>
                </motion.div>
              </motion.section>

              <motion.section
                className="log-right"
                aria-labelledby="log-panel-title"
                initial="hidden"
                animate="shown"
                variants={panelStagger}
              >
                <div className="log-form-wrap">
                  <motion.p className="log-panel-eyebrow" variants={panelItem}>
                    AUTHENTICATED WORKSPACE
                  </motion.p>
                  <motion.h2
                    id="log-panel-title"
                    className="log-panel-title"
                    variants={panelItem}
                  >
                    Sign in
                  </motion.h2>
                  <motion.p className="log-panel-desc" variants={panelItem}>
                    Continue to your policy workspace.
                  </motion.p>

                  <motion.form
                    className="log-form"
                    onSubmit={(event) => void onSubmit(event)}
                    noValidate
                    variants={panelItem}
                  >
                    <div className="log-field">
                      {registrationMessage ? (
                        <div role="status" className="log-success">
                          {registrationMessage}
                        </div>
                      ) : null}
                      {formError ? (
                        <div role="alert" className="log-alert">
                          {formError}
                        </div>
                      ) : null}

                      <label htmlFor={emailId} className="log-field-label">
                        Email address
                      </label>
                      <div className="log-input-wrap">
                        <Mail size={15} aria-hidden="true" className="log-input-icon" />
                        <input
                          id={emailId}
                          type="email"
                          name="email"
                          autoComplete="email"
                          required
                          value={email}
                          onChange={(event) => setEmail(event.target.value)}
                          placeholder="you@example.com"
                          className={cn('log-input', fieldErrors['email'] && 'is-invalid')}
                          aria-invalid={fieldErrors['email'] ? true : undefined}
                          aria-describedby={fieldErrors['email'] ? emailErrorId : undefined}
                        />
                      </div>
                      {fieldErrors['email'] ? (
                        <p id={emailErrorId} className="log-error">
                          {fieldErrors['email']}
                        </p>
                      ) : null}
                    </div>

                    <div className="log-field">
                      <label htmlFor={passwordId} className="log-field-label">
                        Password
                      </label>
                      <div className="log-input-wrap">
                        <Lock size={15} aria-hidden="true" className="log-input-icon" />
                        <input
                          id={passwordId}
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          autoComplete="current-password"
                          required
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          placeholder="Enter your password"
                          className={cn('log-input', fieldErrors['password'] && 'is-invalid')}
                          aria-invalid={fieldErrors['password'] ? true : undefined}
                          aria-describedby={
                            fieldErrors['password'] ? passwordErrorId : undefined
                          }
                        />
                        <button
                          type="button"
                          className="log-toggle"
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          aria-pressed={showPassword}
                          aria-controls={passwordId}
                          onClick={() => setShowPassword((visible) => !visible)}
                        >
                          {showPassword ? (
                            <EyeOff size={15} aria-hidden="true" />
                          ) : (
                            <Eye size={15} aria-hidden="true" />
                          )}
                        </button>
                      </div>
                      {fieldErrors['password'] ? (
                        <p id={passwordErrorId} className="log-error">
                          {fieldErrors['password']}
                        </p>
                      ) : null}
                    </div>

                    <button
                      type="submit"
                      className="log-submit ix-btn ix-lift ix-sweep"
                      disabled={isSubmitting}
                      aria-busy={isSubmitting || undefined}
                    >
                      {isSubmitting ? <span className="ix-spinner" aria-hidden="true" /> : null}
                      <span>{isSubmitting ? 'Signing in...' : 'Sign in'}</span>
                      {isSubmitting ? null : (
                        <ArrowRight size={16} aria-hidden="true" className="log-submit-arrow ix-arrow" />
                      )}
                    </button>

                    <p className="log-account">
                      New to SoubhNiyam?{' '}
                      <Link to={ROUTES.register}>Create an account</Link>
                    </p>
                  </motion.form>

                  <p className="log-session-footer">
                    Protected session · Policy intelligence platform
                  </p>
                </div>
              </motion.section>
            </div>
          </div>
        </main>
      </div>
    </MotionConfig>
  )
}
