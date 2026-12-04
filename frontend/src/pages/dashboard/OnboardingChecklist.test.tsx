// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { OnboardingChecklist } from './OnboardingChecklist'

afterEach(() => {
  cleanup()
})

describe('OnboardingChecklist', () => {
  it('shows the three-step checklist in order', () => {
    render(
      <MemoryRouter>
        <OnboardingChecklist />
      </MemoryRouter>,
    )

    const steps = screen.getAllByRole('listitem').map((item) => item.textContent)
    expect(steps).toHaveLength(3)
    expect(steps[0]).toContain('Add a privacy policy you care about.')
    expect(steps[1]).toContain('Save its first baseline.')
    expect(steps[2]).toContain('We explain future changes and their impact.')
  })

  it('offers the primary CTA and the secondary help link', () => {
    render(
      <MemoryRouter>
        <OnboardingChecklist />
      </MemoryRouter>,
    )

    const primary = screen.getByRole('link', { name: 'Add your first policy' })
    expect(primary.getAttribute('href')).toBe('/app/policies?add=1')

    const help = screen.getByRole('link', { name: 'See how SoubhNiyam works' })
    expect(help.getAttribute('href')).toBe('/')
  })
})
