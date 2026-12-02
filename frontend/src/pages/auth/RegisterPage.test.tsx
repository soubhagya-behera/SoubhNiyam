// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RegisterPage } from './RegisterPage'

const signUp = vi.fn()
const signIn = vi.fn()

vi.mock('../../auth/AuthContext', () => ({
  useAuth: () => ({
    status: 'anonymous',
    email: null,
    isRestoring: false,
    isAuthenticated: false,
    signIn,
    signUp,
    signOut: vi.fn(),
    signOutEverywhere: vi.fn(),
  }),
}))


describe('RegisterPage registration flow', () => {
  beforeEach(() => {
    signUp.mockReset()
    signIn.mockReset()
    signUp.mockResolvedValue({ email: 'user@example.com' })
  })

  afterEach(() => {
    cleanup()
  })

  it('creates an account without signing in and redirects to login', async () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<div>Login destination</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(document.querySelector('input[name="email"]')!, {
      target: { value: 'user@example.com' },
    })
    fireEvent.change(document.querySelector('input[name="password"]')!, {
      target: { value: 'correct-horse-1' },
    })
    fireEvent.click(screen.getByRole('button', { name: /register/i }))

    await waitFor(() => {
      expect(screen.getByText('Login destination')).toBeTruthy()
    })
    expect(signUp).toHaveBeenCalledWith('user@example.com', 'correct-horse-1')
    expect(signIn).not.toHaveBeenCalled()
  })

  it('shows only the enforced rules and rejects a short password', async () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<div>Login destination</div>} />
        </Routes>
      </MemoryRouter>,
    )

    expect(screen.getByText('At least 8 characters')).toBeTruthy()
    expect(screen.getByText('At most 72 UTF-8 bytes')).toBeTruthy()
    expect(screen.queryByText(/special character/i)).toBeNull()

    fireEvent.change(document.querySelector('input[name="email"]')!, {
      target: { value: 'user@example.com' },
    })
    fireEvent.change(document.querySelector('input[name="password"]')!, {
      target: { value: 'short' },
    })
    fireEvent.click(screen.getByRole('button', { name: /register/i }))

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Use at least 8 characters.',
    )
    expect(signUp).not.toHaveBeenCalled()
  })

  it('toggles password visibility', () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <RegisterPage />
      </MemoryRouter>,
    )

    const password = document.querySelector('input[name="password"]') as HTMLInputElement
    expect(password.type).toBe('password')

    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(password.type).toBe('text')
    expect(
      screen.getByRole('button', { name: 'Hide password' }).getAttribute('aria-pressed'),
    ).toBe('true')

    fireEvent.click(screen.getByRole('button', { name: 'Hide password' }))
    expect(password.type).toBe('password')
  })

  it('disables the button and shows a spinner while registering', async () => {
    let resolveSignUp!: (value: { email: string }) => void
    signUp.mockImplementation(
      () => new Promise<{ email: string }>((resolve) => { resolveSignUp = resolve }),
    )

    render(
      <MemoryRouter initialEntries={['/register']}>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/login" element={<div>Login destination</div>} />
        </Routes>
      </MemoryRouter>,
    )

    fireEvent.change(document.querySelector('input[name="email"]')!, {
      target: { value: 'user@example.com' },
    })
    fireEvent.change(document.querySelector('input[name="password"]')!, {
      target: { value: 'correct-horse-1' },
    })
    const submit = screen.getByRole('button', { name: /register/i })
    fireEvent.click(submit)

    await waitFor(() => expect(submit.hasAttribute('disabled')).toBe(true))
    expect(submit.getAttribute('aria-busy')).toBe('true')
    expect(screen.getByText('Creating account...')).toBeTruthy()
    expect(document.querySelector('.ix-spinner')).toBeTruthy()

    await act(async () => { resolveSignUp({ email: 'user@example.com' }) })
    expect(await screen.findByText('Login destination')).toBeTruthy()
  })

  it('shows an API failure in an alert', async () => {
    signUp.mockRejectedValueOnce(new Error('Email is already registered'))

    render(
      <MemoryRouter initialEntries={['/register']}>
        <RegisterPage />
      </MemoryRouter>,
    )

    fireEvent.change(document.querySelector('input[name="email"]')!, {
      target: { value: 'user@example.com' },
    })
    fireEvent.change(document.querySelector('input[name="password"]')!, {
      target: { value: 'correct-horse-1' },
    })
    fireEvent.click(screen.getByRole('button', { name: /register/i }))

    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      'Email is already registered',
    )
  })
})
