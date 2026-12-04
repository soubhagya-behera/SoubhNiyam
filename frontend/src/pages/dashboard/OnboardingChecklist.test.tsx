// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { OnboardingChecklist } from './OnboardingChecklist'

afterEach(() => {
  cleanup()
})

function renderChecklist(completed?: number) {
  const props = completed === undefined ? {} : { completed }
  render(
    <MemoryRouter>
      <OnboardingChecklist {...props} />
    </MemoryRouter>,
  )
}

describe('OnboardingChecklist', () => {
  it('shows the connected setup workflow in order', () => {
    renderChecklist()

    const steps = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(steps).toHaveLength(3)
    expect(steps[0]).toContain('Track a policy')
    expect(steps[1]).toContain('Establish its baseline')
    expect(steps[2]).toContain('Understand its impact')
    expect(screen.getByRole('heading', { name: 'Set up your workspace' })).toBeTruthy()
  })

  it('shows progress only when the caller reports completed steps', () => {
    renderChecklist()
    expect(screen.queryByText(/steps complete/)).toBeNull()

    cleanup()
    renderChecklist(2)
    expect(screen.getByText('2 of 3 steps complete')).toBeTruthy()
    expect(document.querySelectorAll('.ov-step-done')).toHaveLength(2)
  })

  it('keeps the primary CTA and the secondary help link', () => {
    renderChecklist()

    const primary = screen.getByRole('link', { name: 'Add your first policy' })
    expect(primary.getAttribute('href')).toBe('/app/policies?add=1')

    const help = screen.getByRole('link', { name: 'See how SoubhNiyam works' })
    expect(help.getAttribute('href')).toBe('/')
  })
})
