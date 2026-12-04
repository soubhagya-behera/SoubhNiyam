// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { HeroSection } from './HeroSection'

afterEach(() => {
  cleanup()
})

describe('HeroSection CTAs', () => {
  it('opens the add form directly from the primary CTA', () => {
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    )

    const primary = screen.getByRole('link', { name: 'Add a policy' })
    expect(primary.getAttribute('href')).toBe('/app/policies?add=1')
  })

  it('navigates to the policy list without opening the form for the secondary CTA', () => {
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    )

    const secondary = screen.getByRole('link', { name: 'View policies' })
    expect(secondary.getAttribute('href')).toBe('/app/policies')
    expect(secondary.getAttribute('href')).not.toContain('add=1')
  })
})
