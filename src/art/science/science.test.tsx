import { render, screen } from '@testing-library/react'
import { AtmosphereArt, WaterCycleArt, ATM_LABEL_ZONES, WATER_LABEL_ZONES } from './index'
import * as art from '../index'

describe('WaterCycleArt', () => {
  it('con show solo enciende las zonas pedidas', () => {
    const { container } = render(<WaterCycleArt title="El ciclo del agua" show={['sol', 'mar']} />)
    const on = [...container.querySelectorAll('g[data-zone]')].filter((g) => g.getAttribute('data-on') === 'true').map((g) => g.getAttribute('data-zone'))
    expect(on.sort()).toEqual(['mar', 'sol'])
    expect(container.querySelectorAll('g[data-zone]').length).toBe(9)
  })

  it('por defecto enciende todas', () => {
    const { container } = render(<WaterCycleArt title="t" />)
    expect(container.querySelectorAll('g[data-zone][data-on="true"]').length).toBe(9)
  })

  it('focus marca solo la zona señalada', () => {
    const { container } = render(<WaterCycleArt title="t" focus="condensacion" />)
    const f = container.querySelectorAll('g[data-focus="true"]')
    expect(f.length).toBe(1)
    expect(f[0].getAttribute('data-zone')).toBe('condensacion')
  })

  it('labels muestra ese texto y ninguna otra etiqueta', () => {
    const { container } = render(<WaterCycleArt title="t" labels={{ evaporacion: 'Evaporación' }} />)
    expect(screen.getByText('Evaporación')).toBeInTheDocument()
    expect(container.querySelectorAll('[data-label-zone]').length).toBe(1)
  })

  it('slot se renderiza en las 4 anclas de etiqueta', () => {
    const { container } = render(<WaterCycleArt title="t" slot={(z) => <button type="button">hueco {z}</button>} />)
    expect(container.querySelectorAll('[data-label-zone]').length).toBe(4)
    for (const z of WATER_LABEL_ZONES) {
      expect(container.querySelector(`[data-label-zone="${z}"]`)).toContainElement(screen.getByText(`hueco ${z}`))
    }
  })

  it('es una imagen accesible con título y sin texto incrustado de nombres', () => {
    const { container } = render(<WaterCycleArt title="El ciclo del agua" />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('role', 'img')
    expect(svg).toHaveAttribute('viewBox', '0 0 1000 620')
    expect(svg.querySelector('title')).toHaveTextContent('El ciclo del agua')
    expect(screen.getByRole('img', { name: 'El ciclo del agua' })).toBeInTheDocument()
  })
})

describe('listas de zonas y exportación', () => {
  it('WATER_LABEL_ZONES y ATM_LABEL_ZONES', () => {
    expect(WATER_LABEL_ZONES).toEqual(['evaporacion', 'condensacion', 'precipitacion', 'recogida'])
    expect(ATM_LABEL_ZONES).toEqual(['troposfera', 'estratosfera', 'mesosfera', 'termosfera', 'exosfera'])
  })
  it('AtmosphereArt es un esqueleto que no pinta nada', () => {
    const { container } = render(<AtmosphereArt title="t" />)
    expect(container).toBeEmptyDOMElement()
  })
  it('src/art exporta los dibujos', () => {
    expect(art.WaterCycleArt).toBe(WaterCycleArt)
    expect(art.AtmosphereArt).toBe(AtmosphereArt)
  })
})
