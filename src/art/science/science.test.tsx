import { render, screen } from '@testing-library/react'
import { AtmosphereArt, WaterCycleArt, ATM_LABEL_ZONES, WATER_ANCHORS, WATER_LABEL_ZONES } from './index'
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

describe('etiquetas junto a su flecha', () => {
  it('el ancla de cada etiqueta queda a menos de 200 unidades de la insignia de su número', () => {
    const { container } = render(<WaterCycleArt title="t" />)
    WATER_LABEL_ZONES.forEach((z, i) => {
      const b = container.querySelector(`circle[data-badge="${i + 1}"]`)!
      const a = WATER_ANCHORS[z]!
      const d = Math.hypot(Number(b.getAttribute('cx')) - a.x, Number(b.getAttribute('cy')) - a.y)
      expect(d).toBeLessThan(200)
    })
  })
  it('el anillo de foco no está dentro de ninguna zona atenuable, ni con la zona apagada', () => {
    const { container } = render(<WaterCycleArt title="t" show={['sol']} focus="recogida" />)
    const ring = container.querySelector('[data-ring="recogida"]')!
    expect(ring).toBeInTheDocument()
    expect(ring.closest('g[data-on]')).toBeNull()
  })
})

describe('listas de zonas y exportación', () => {
  it('WATER_LABEL_ZONES y ATM_LABEL_ZONES', () => {
    expect(WATER_LABEL_ZONES).toEqual(['evaporacion', 'condensacion', 'precipitacion', 'recogida'])
    expect(ATM_LABEL_ZONES).toEqual(['troposfera', 'estratosfera', 'mesosfera', 'termosfera', 'exosfera'])
  })
  it('src/art exporta los dibujos', () => {
    expect(art.WaterCycleArt).toBe(WaterCycleArt)
    expect(art.AtmosphereArt).toBe(AtmosphereArt)
  })
})

describe('AtmosphereArt', () => {
  const zonesOn = (container: HTMLElement) =>
    [...container.querySelectorAll('g[data-zone]')].filter((g) => g.getAttribute('data-on') === 'true').map((g) => g.getAttribute('data-zone'))

  it('dibuja la Tierra y las cinco capas, todas encendidas por defecto', () => {
    const { container } = render(<AtmosphereArt title="t" />)
    expect([...container.querySelectorAll('g[data-zone]')].map((g) => g.getAttribute('data-zone')).sort()).toEqual(['tierra', ...ATM_LABEL_ZONES].sort())
    expect(zonesOn(container)).toHaveLength(6)
  })

  it('con show solo enciende las zonas pedidas', () => {
    const { container } = render(<AtmosphereArt title="t" show={['tierra', 'troposfera']} />)
    expect(zonesOn(container).sort()).toEqual(['tierra', 'troposfera'])
  })

  it('las capas van de abajo arriba y ninguna es tan fina que no quepa su nombre', () => {
    const { container } = render(<AtmosphereArt title="t" />)
    const bands = ATM_LABEL_ZONES.map((z) => container.querySelector(`g[data-zone="${z}"] [data-band]`)!)
    const tops = bands.map((b) => Number(b.getAttribute('data-top')))
    const bottoms = bands.map((b) => Number(b.getAttribute('data-bottom')))
    for (let k = 1; k < tops.length; k++) expect(bottoms[k], ATM_LABEL_ZONES[k]).toBe(tops[k - 1])
    // At the centre of the drawing each layer is at least 70 units of 620 tall (non-proportional on purpose).
    ATM_LABEL_ZONES.forEach((z, k) => expect(bottoms[k] - tops[k], z).toBeGreaterThanOrEqual(70))
  })

  it('focus marca solo la capa señalada, y su anillo no se atenúa', () => {
    const { container } = render(<AtmosphereArt title="t" show={['tierra']} focus="mesosfera" />)
    const f = container.querySelectorAll('g[data-focus="true"]')
    expect(f.length).toBe(1)
    expect(f[0].getAttribute('data-zone')).toBe('mesosfera')
    const ring = container.querySelector('[data-ring="mesosfera"]')!
    expect(ring).toBeInTheDocument()
    expect(ring.closest('g[data-on]')).toBeNull()
  })

  it('labels muestra ese texto con la inicial resaltada (la de la frase de los elefantes), y ninguna otra etiqueta', () => {
    const { container } = render(<AtmosphereArt title="t" labels={{ estratosfera: 'Estratosfera' }} />)
    const label = container.querySelector('[data-label-zone="estratosfera"]')!
    expect(label).toHaveTextContent('Estratosfera')
    expect(label.querySelector('[data-initial]')).toHaveTextContent(/^E$/)
    expect(container.querySelectorAll('[data-label-zone]').length).toBe(1)
  })

  it('slot se renderiza en las 5 capas', () => {
    const { container } = render(<AtmosphereArt title="t" slot={(z) => <button type="button">hueco {z}</button>} />)
    expect(container.querySelectorAll('[data-label-zone]').length).toBe(5)
    for (const z of ATM_LABEL_ZONES) {
      expect(container.querySelector(`[data-label-zone="${z}"]`)).toContainElement(screen.getByText(`hueco ${z}`))
    }
  })

  it('las etiquetas se alternan a izquierda y derecha, para que dos capas vecinas no se pisen', () => {
    const { container } = render(<AtmosphereArt title="t" slot={() => <span>x</span>} />)
    const lefts = ATM_LABEL_ZONES.map((z) => parseFloat((container.querySelector(`[data-label-zone="${z}"]`) as HTMLElement).style.left))
    for (let k = 1; k < lefts.length; k++) expect(Math.abs(lefts[k] - lefts[k - 1]), ATM_LABEL_ZONES[k]).toBeGreaterThanOrEqual(30)
  })

  it('es una imagen accesible con título y sin nombres incrustados', () => {
    const { container } = render(<AtmosphereArt title="Las capas de la atmósfera" />)
    const svg = container.querySelector('svg')!
    expect(svg).toHaveAttribute('viewBox', '0 0 1000 620')
    expect(screen.getByRole('img', { name: 'Las capas de la atmósfera' })).toBeInTheDocument()
    expect(svg.querySelectorAll('text').length).toBe(0)
  })
})
