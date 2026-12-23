import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { COUNTED, VisitCounter } from './VisitCounter'

const scripts = () => document.head.querySelectorAll('script[data-website-id]').length

describe('VisitCounter', () => {
  it('counts only pages for adults, never the children’s area or the family panel', () => {
    for (const p of COUNTED) expect(p).not.toMatch(/^\/(kids|play|adult|dev)/)
    expect(COUNTED.has('/')).toBe(false)
  })
  it('loads nothing outside repasitos.es', () => {
    render(<MemoryRouter initialEntries={['/welcome']}><VisitCounter /></MemoryRouter>)
    expect(scripts()).toBe(0)
  })
})
