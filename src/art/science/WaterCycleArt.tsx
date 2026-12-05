/* El ciclo del agua en estilo C (lúdico y colorista): mar a la izquierda, Sol arriba, nube de gotitas, lluvia sobre la
   montaña, río de vuelta al mar y agua subterránea bajo el suelo. El vapor que sube NO se ve: se dibuja como ondas
   suaves y flechas, nunca como nube. Sin texto incrustado: los nombres entran por `labels` / `slot` (HTML encima).
   Cada zona es un <g data-zone>. */
import { useId } from 'react'
import clsx from 'clsx'
import s from './science.module.css'
import { WATER_ANCHORS, WATER_LABEL_ZONES, type ScienceArtProps, type WaterZone } from './zones'

const INK = '#2e1a47'
const ARROW = '#7c3aed'

/** Anillo de foco de cada zona (elipse en unidades del viewBox). */
const RINGS: Record<WaterZone, { cx: number; cy: number; rx: number; ry: number }> = {
  sol: { cx: 120, cy: 90, rx: 80, ry: 80 },
  mar: { cx: 170, cy: 515, rx: 175, ry: 100 },
  evaporacion: { cx: 290, cy: 270, rx: 135, ry: 150 },
  condensacion: { cx: 480, cy: 95, rx: 240, ry: 95 },
  precipitacion: { cx: 720, cy: 160, rx: 170, ry: 125 },
  recogida: { cx: 468, cy: 358, rx: 165, ry: 62 },
  montana: { cx: 770, cy: 330, rx: 150, ry: 120 },
  rio: { cx: 480, cy: 420, rx: 200, ry: 40 },
  subterranea: { cx: 600, cy: 530, rx: 330, ry: 50 },
}

function Drop({ x, y, delay, big }: { x: number; y: number; delay: number; big?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${big ? 1.25 : 1})`}>
      <g className={s.drop} style={{ animationDelay: `${delay}s` }}>
        <path d="M0,-11 C7,-2 8,5 0,8 C-8,5 -7,-2 0,-11 Z" fill="#60a5fa" stroke={INK} strokeWidth={2.2} strokeLinejoin="round" />
        <circle cx={-2.5} cy={1} r={1.6} fill="#fff" opacity={0.8} />
      </g>
    </g>
  )
}

/** Flecha curva con cabeza y número. `d` es una cúbica; `head` es la posición final y el ángulo en grados. */
function Arrow({ d, head, badge, n }: { d: string; head: { x: number; y: number; deg: number }; badge: { x: number; y: number }; n: number }) {
  return (
    <g>
      <path d={d} fill="none" stroke={INK} strokeWidth={15} strokeLinecap="round" />
      <path d={d} fill="none" stroke={ARROW} strokeWidth={8} strokeLinecap="round" />
      <g transform={`translate(${head.x} ${head.y}) rotate(${head.deg})`}>
        <path d="M17,0 L-7,-14 L-7,14 Z" fill={ARROW} stroke={INK} strokeWidth={4} strokeLinejoin="round" />
      </g>
      <circle data-badge={n} cx={badge.x} cy={badge.y} r={19} fill="#facc15" stroke={INK} strokeWidth={3.5} />
      <text x={badge.x} y={badge.y + 8} textAnchor="middle" fontFamily="var(--font-display), system-ui, sans-serif" fontWeight={800} fontSize={25} fill={INK}>{n}</text>
    </g>
  )
}

export function WaterCycleArt({ show = 'all', focus = null, labels, slot, title }: ScienceArtProps<WaterZone>) {
  const raw = useId()
  const tid = 'wc' + raw.replace(/[^a-zA-Z0-9]/g, '')
  const on = (z: WaterZone) => show === 'all' || show.includes(z)
  const zone = (z: WaterZone, children: React.ReactNode) => {
    return (
      <g key={z} className={s.zone} data-zone={z} data-on={on(z)} data-focus={focus === z ? 'true' : undefined}>
        {children}
      </g>
    )
  }
  const rays = Array.from({ length: 12 }, (_, i) => i * 30)

  return (
    <div className={s.root}>
      <svg className={s.svg} viewBox="0 0 1000 620" role="img" aria-labelledby={tid} strokeLinejoin="round">
        <title id={tid}>{title}</title>
        <defs>
          <linearGradient id={tid + 's'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#bfdbfe" />
            <stop offset="1" stopColor="#eff6ff" />
          </linearGradient>
        </defs>
        {/* Cielo y fondo (siempre visibles) */}
        <rect x={0} y={0} width={1000} height={620} fill={`url(#${tid}s)`} />

        {zone('sol', (
          <g>
            {rays.map((a) => (
              <line key={a} x1={120} y1={36} x2={120} y2={20} stroke={INK} strokeWidth={9} strokeLinecap="round" transform={`rotate(${a} 120 90)`} />
            ))}
            {rays.map((a) => (
              <line key={'i' + a} x1={120} y1={36} x2={120} y2={20} stroke="#facc15" strokeWidth={4} strokeLinecap="round" transform={`rotate(${a} 120 90)`} />
            ))}
            <circle cx={120} cy={90} r={46} fill="#facc15" stroke={INK} strokeWidth={4} />
            <circle cx={104} cy={84} r={4.5} fill={INK} />
            <circle cx={136} cy={84} r={4.5} fill={INK} />
            <path d="M104,102 Q120,116 136,102" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
            <circle cx={95} cy={98} r={7} fill="#fb923c" opacity={0.55} />
            <circle cx={145} cy={98} r={7} fill="#fb923c" opacity={0.55} />
          </g>
        ))}

        {zone('mar', (
          <g>
            <path d="M0,412 Q42,396 85,412 T170,412 T255,412 T345,412 L345,620 L0,620 Z" fill="#38bdf8" stroke={INK} strokeWidth={4} />
            <path d="M0,452 Q42,438 85,452 T170,452 T255,452 T345,452" fill="none" stroke="#7dd3fc" strokeWidth={5} strokeLinecap="round" />
            <path d="M0,582 Q42,568 85,582 T170,582 T255,582 T345,582" fill="none" stroke="#0ea5e9" strokeWidth={5} strokeLinecap="round" />
            <path d="M30,610 Q70,596 110,610 T190,610" fill="none" stroke="#7dd3fc" strokeWidth={5} strokeLinecap="round" />
          </g>
        ))}

        {/* Suelo, montaña y río */}
        <g>
          <path d="M318,620 L338,440 Q346,406 384,405 H1000 V620 Z" fill="#e9b98a" stroke={INK} strokeWidth={4} />
          <path d="M338,440 Q346,406 384,405 H1000 V430 H352 Z" fill="#86efac" stroke={INK} strokeWidth={4} />
          {[[420, 480, 9], [470, 590, 7], [560, 470, 8], [900, 470, 9], [940, 580, 7], [650, 585, 8], [400, 540, 6]].map(([x, y, r]) => (
            <ellipse key={`${x}-${y}`} cx={x} cy={y} rx={r * 1.3} ry={r} fill="#d19a6b" stroke={INK} strokeWidth={2.5} />
          ))}
        </g>

        {zone('montana', (
          <g>
            <path d="M505,410 L640,300 L700,255 L760,215 L834,276 L900,330 L1000,378 V412 Z" fill="#86efac" stroke={INK} strokeWidth={4} />
            <path d="M760,215 L707,250 L732,260 L756,244 L778,264 L802,250 L834,276 Z" fill="#fff" stroke={INK} strokeWidth={4} />
            <path d="M620,330 L660,400 M880,345 L930,408 M770,300 L800,405" fill="none" stroke="#4ade80" strokeWidth={6} strokeLinecap="round" />
          </g>
        ))}

        {zone('rio', (
          <g>
            <path d="M690,300 C660,330 720,350 650,375 S590,408 540,415 S420,426 340,428 S340,432 334,432" fill="none" stroke={INK} strokeWidth={30} strokeLinecap="round" />
            <path d="M690,300 C660,330 720,350 650,375 S590,408 540,415 S420,426 340,428 S340,432 334,432" fill="none" stroke="#38bdf8" strokeWidth={21} strokeLinecap="round" />
            <path className={s.flow} d="M690,300 C660,330 720,350 650,375 S590,408 540,415 S420,426 340,428 S340,432 334,432" />
          </g>
        ))}

        {zone('subterranea', (
          <g>
            <path d="M905,498 C810,520 710,490 610,525 S440,562 330,562 S300,564 318,566" fill="none" stroke={INK} strokeWidth={26} strokeLinecap="round" />
            <path d="M905,498 C810,520 710,490 610,525 S440,562 330,562 S300,564 318,566" fill="none" stroke="#7dd3fc" strokeWidth={17} strokeLinecap="round" />
            <path className={s.flow} d="M905,498 C810,520 710,490 610,525 S440,562 330,562 S300,564 318,566" />
            <path d="M790,481 L790,507" fill="none" stroke="#60a5fa" strokeWidth={3.5} strokeLinecap="round" strokeDasharray="2 7" />
            {[[790, 445], [790, 470]].map(([x, y]) => (
              <path key={y} transform={`translate(${x} ${y})`} d="M0,-11 C7,-2 8,5 0,8 C-8,5 -7,-2 0,-11 Z" fill="#60a5fa" stroke={INK} strokeWidth={2.2} />
            ))}
          </g>
        ))}

        {zone('evaporacion', (
          <g>
            {[262, 300, 338].map((x, i) => (
              <path key={x} className={s.vapor} style={{ animationDelay: `${-i * 0.7}s` }} d={`M${x},398 q16,-22 0,-44 t0,-44 t0,-44 t0,-44 t0,-44`} />
            ))}
            <Arrow d="M270,388 C330,332 355,262 392,208" head={{ x: 392, y: 208, deg: -55.6 }} badge={{ x: 340, y: 297 }} n={1} />
          </g>
        ))}

        {zone('condensacion', (
          <g>
            <path d="M520,168 A38,38 0 0 1 508,112 A46,46 0 0 1 584,84 A42,42 0 0 1 656,98 A38,38 0 0 1 684,168 Z" fill="#fff" stroke={INK} strokeWidth={4} />
            {[[540, 142, 7], [575, 120, 8], [610, 140, 7], [640, 112, 8], [660, 148, 6], [580, 152, 6], [545, 112, 5], [615, 100, 6]].map(([x, y, r]) => (
              <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#bae6fd" stroke="#38bdf8" strokeWidth={2.5} />
            ))}
            <Arrow d="M408,162 C420,104 452,80 500,72" head={{ x: 500, y: 72, deg: -9.1 }} badge={{ x: 440, y: 97 }} n={2} />
          </g>
        ))}

        {zone('precipitacion', (
          <g>
            {[[585, 205, 0], [615, 235, 0.5], [648, 207, 1.0], [676, 238, 0.3], [602, 270, 0.8], [640, 270, 1.2], [700, 205, 0.6], [735, 180, 0.1]].map(([x, y, d]) => (
              <Drop key={`${x}-${y}`} x={x} y={y} delay={d} />
            ))}
            <Arrow d="M715,125 C770,105 795,150 780,196" head={{ x: 780, y: 196, deg: 108.4 }} badge={{ x: 774, y: 136 }} n={3} />
          </g>
        ))}

        {zone('recogida', (
          <g>
            <Arrow d="M600,366 C530,378 440,386 335,392" head={{ x: 335, y: 392, deg: 176.7 }} badge={{ x: 481, y: 381 }} n={4} />
          </g>
        ))}
        {/* El anillo de foco va fuera de los grupos de zona: no hereda su atenuación. */}
        {focus && (
          <ellipse className={s.ring} data-ring={focus} cx={RINGS[focus].cx} cy={RINGS[focus].cy} rx={RINGS[focus].rx} ry={RINGS[focus].ry} />
        )}
      </svg>

      {WATER_LABEL_ZONES.map((z) => {
        const text = labels?.[z]
        const extra = slot?.(z)
        if (!text && !extra) return null
        const a = WATER_ANCHORS[z]!
        return (
          <div key={z} className={clsx(s.label)} data-label-zone={z} style={{ left: `${a.x / 10}%`, top: `${(a.y / 620) * 100}%` }}>
            {text && <span className={s.name}>{text}</span>}
            {extra}
          </div>
        )
      })}
    </div>
  )
}
