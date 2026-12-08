// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import { HeroSection } from './HeroSection'

afterEach(() => {
  cleanup()
})

describe('HeroSection', () => {
  it('opens the add form directly from the primary CTA', () => {
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    )

    const primary = screen.getByRole('link', { name: 'Add a policy' })
    expect(primary.getAttribute('href')).toBe('/app/policies?add=1')
  })

  it('keeps a single clear action in the welcome block', () => {
    render(
      <MemoryRouter>
        <HeroSection />
      </MemoryRouter>,
    )

    expect(screen.getAllByRole('link')).toHaveLength(1)
    expect(screen.queryByRole('link', { name: 'View policies' })).toBeNull()
  })
})
