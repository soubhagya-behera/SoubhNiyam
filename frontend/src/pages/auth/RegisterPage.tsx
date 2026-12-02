import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { MotionConfig, motion } from 'framer-motion'
import type { Variants } from 'framer-motion'
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Check,
  Eye,
  EyeOff,
  Layers,
  Lock,
  Mail,
  ShieldCheck,
  Zap,
} from 'lucide-react'
import { isApiError, toErrorMessage } from '../../api/errors'
import { useAuth } from '../../auth/AuthContext'
import { BrandMark } from '../../components/navigation/BrandMark'
import { ROUTES } from '../../app/routes'
import { cn } from '../../lib/cn'
import './login.css'
import './login-form.css'
import './login-motion.css'
import './register.css'

/** Mirrors the backend's authoritative registration password policy. */
const MIN_PASSWORD_LENGTH = 8
const MAX_PASSWORD_UTF8_BYTES = 72

const FEATURES = [
  { label: 'Real-time\ntracking', Icon: Zap },
  { label: 'Impact\ninsights', Icon: BarChart3 },
  { label: 'Version\nhistory', Icon: Layers },
]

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

const titleStagger: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.07 } },
}

const titleLine: Variants = {
  hidden: { opacity: 0, y: 12 },
  shown: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, ease: EASE },
  },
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

/** Same decorative layer as Login, driven entirely by login-motion.css. */
function RegisterBackdrop() {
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

export function RegisterPage() {
  const { signUp, status } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const emailId = useId()
  const passwordId = useId()
  const emailErrorId = `${emailId}-error`
  const passwordRulesId = `${passwordId}-rules`
  const passwordErrorId = `${passwordId}-error`

  const hasMinLength = password.length >= MIN_PASSWORD_LENGTH
  const hasValidBytes =
    password.length > 0 &&
    new TextEncoder().encode(password).length <= MAX_PASSWORD_UTF8_BYTES

  if (status === 'authenticated') {
    return <Navigate to={ROUTES.app} replace />
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    setFieldErrors({})

    if (password.length < MIN_PASSWORD_LENGTH) {
      setFieldErrors({
        password: `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
      })
      return
    }

    setIsSubmitting(true)
    try {
      const created = await signUp(email.trim(), password)
      // Registration creates the account only; the user signs in explicitly
      // from the login page instead of being authenticated here.
      navigate(ROUTES.login, {
        replace: true,
        state: { registrationSuccess: true, email: created.email },
      })
    } catch (error) {
      if (isApiError(error)) {
        setFieldErrors(error.fieldErrors)
      }
      setFormError(toErrorMessage(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="log reg">
        <RegisterBackdrop />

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
                aria-labelledby="reg-title"
                initial="hidden"
                animate="shown"
                variants={storyStagger}
              >
                <motion.p className="log-eyebrow" variants={storyItem}>
                  POLICY CHANGE INTELLIGENCE
                  <span className="log-eyebrow-slash">/</span>
                  <span className="log-eyebrow-node">NODE 01</span>
                </motion.p>

                <motion.h1
                  id="reg-title"
                  className="log-title"
                  variants={titleStagger}
                >
                  <motion.span className="log-title-line" variants={titleLine}>
                    Create your
                  </motion.span>
                  <motion.span className="log-title-line" variants={titleLine}>
                    workspace.
                  </motion.span>
                  <motion.span
                    className="log-title-line log-title-accent"
                    variants={titleLine}
                  >
                    Drive real impact.
                  </motion.span>
                </motion.h1>

                <motion.p className="log-lede" variants={storyItem}>
                  Set up your account to track policy changes, assess their
                  impact and stay ahead.
                </motion.p>

                <motion.ul
                  className="reg-features"
                  variants={storyItem}
                  aria-label="Workspace highlights"
                >
                  {FEATURES.map(({ label, Icon }) => (
                    <li key={label}>
                      <span className="reg-feature-tile" aria-hidden="true">
                        <Icon size={16} />
                      </span>
                      <span className="reg-feature-label">
                        {label.split('\n').map((line, index) => (
                          <span key={`${label}-${index}`}>{line}</span>
                        ))}
                      </span>
                    </li>
                  ))}
                </motion.ul>

                <motion.div
                  className="log-status-strip"
                  variants={storyItem}
                  aria-label="Registration security status"
                >
                  <span className="log-terminal" aria-hidden="true">
                    <span className="log-terminal-prompt">&gt;_</span>
                    <span className="log-terminal-cursor" />
                  </span>
                  <span className="log-status-divider" aria-hidden="true" />
                  <span className="log-status-label">SECURE REGISTRATION</span>
                  <span className="log-status-divider" aria-hidden="true" />
                  <span className="log-status-live">
                    <span className="log-status-dot" aria-hidden="true" />
                    ENCRYPTED CHANNEL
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
                aria-labelledby="reg-panel-title"
                initial="hidden"
                animate="shown"
                variants={panelStagger}
              >
                <div className="log-form-wrap">
                  <motion.p className="log-panel-eyebrow" variants={panelItem}>
                    CREATE YOUR ACCOUNT
                  </motion.p>
                  <motion.h2
                    id="reg-panel-title"
                    className="log-panel-title"
                    variants={panelItem}
                  >
                    Start with clarity.
                  </motion.h2>
                  <motion.p className="log-panel-desc" variants={panelItem}>
                    Create your workspace.
                  </motion.p>

                  <motion.form
                    className="log-form"
                    onSubmit={(event) => void onSubmit(event)}
                    noValidate
                    variants={panelItem}
                  >
                    <div className="log-field">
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
                        <p id={emailErrorId} className="log-error" role="alert">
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
                          autoComplete="new-password"
                          required
                          value={password}
                          onChange={(event) => setPassword(event.target.value)}
                          placeholder="Minimum 8 characters"
                          className={cn('log-input', fieldErrors['password'] && 'is-invalid')}
                          aria-invalid={fieldErrors['password'] ? true : undefined}
                          aria-describedby={
                            fieldErrors['password']
                              ? `${passwordRulesId} ${passwordErrorId}`
                              : passwordRulesId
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
                      <div id={passwordRulesId} className="reg-rules">
                        <p className={cn('reg-rule', hasMinLength && 'is-met')}>
                          <span className="reg-rule-mark" aria-hidden="true">
                            {hasMinLength ? <Check size={11} /> : null}
                          </span>
                          At least {MIN_PASSWORD_LENGTH} characters
                        </p>
                        <p className={cn('reg-rule', hasValidBytes && 'is-met')}>
                          <span className="reg-rule-mark" aria-hidden="true">
                            {hasValidBytes ? <Check size={11} /> : null}
                          </span>
                          At most {MAX_PASSWORD_UTF8_BYTES} UTF-8 bytes
                        </p>
                      </div>
                      {fieldErrors['password'] ? (
                        <p id={passwordErrorId} className="log-error" role="alert">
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
                      <span>{isSubmitting ? 'Creating account...' : 'Register'}</span>
                      {isSubmitting ? null : (
                        <ArrowRight size={16} aria-hidden="true" className="log-submit-arrow ix-arrow" />
                      )}
                    </button>

                    <p className="log-account">
                      Already have an account?{' '}
                      <Link to={ROUTES.login} className="ix-link">
                        Sign in
                      </Link>
                    </p>
                  </motion.form>

                  <p className="log-session-footer reg-session-footer">
                    <ShieldCheck size={13} aria-hidden="true" />
                    Your password is hashed, never stored in plain text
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
