/* Las capas de la atmósfera en estilo C (lúdico y colorista): la Tierra curva abajo y, encima, cinco franjas que siguen su
   curva, de abajo arriba: troposfera (nube con lluvia y Gotita), estratosfera (sombrilla de ozono y avión), mesosfera
   (estrella fugaz), termosfera (aurora y Estación Espacial) y exosfera (satélite), y por fin el espacio con estrellas.
   Los grosores NO son proporcionales (la troposfera mide unos 12 km y la exosfera miles): todas las franjas tienen casi el
   mismo grosor para que cada una lleve su nombre y su icono. La Tierra ocupa la parte de abajo con holgura: en el cuento,
   Lumi y {pet} se quedan de pie sobre ella sin tapar la troposfera. Sin texto incrustado: los nombres entran por `labels` /
   `slot` (HTML encima), alternados a izquierda y derecha para que dos capas vecinas no se pisen. Cada zona es un <g data-zone>. */
import { useId } from 'react'
import clsx from 'clsx'
import s from './science.module.css'
import { ATM_LABEL_ZONES, type AtmZone, type ScienceArtProps } from './zones'

const INK = '#2e1a47'
const W = 1000
const H = 620
/** Centre of the circles of the Earth and the layers (far below the drawing: a gentle curve). */
const CY = 2600
const CX = W / 2
/** Radius of the top of the Earth and of each layer (top at the centre: 420, 340, 262, 185, 108, 32). */
const R: Record<AtmZone, number> = { tierra: 2180, troposfera: 2260, estratosfera: 2338, mesosfera: 2415, termosfera: 2492, exosfera: 2568 }
const LAYERS: AtmZone[] = ['tierra', ...ATM_LABEL_ZONES]
const below = (z: AtmZone): number | null => {
  const i = LAYERS.indexOf(z)
  return i > 0 ? R[LAYERS[i - 1]] : null
}

/** Height of the circle of radius `r` at `x`. */
const yAt = (r: number, x: number) => CY - Math.sqrt(r * r - (x - CX) ** 2)
const f = (n: number) => Math.round(n * 10) / 10
/** The arc of radius `r` across the whole drawing, left to right (`back`: right to left). */
const arc = (r: number, back = false) => {
  const [a, b] = back ? [W, 0] : [0, W]
  return `${f(a)},${f(yAt(r, a))} A${r},${r} 0 0 ${back ? 0 : 1} ${b},${f(yAt(r, b))}`
}
/** The band of a layer: between its arc and the one below it (the Earth: down to the bottom edge). */
const bandPath = (z: AtmZone) => {
  const inner = below(z)
  return inner === null ? `M${arc(R[z])} L${W},${H} L0,${H} Z` : `M${arc(R[z])} L${arc(inner, true)} Z`
}
/** The middle of a layer at `x`. */
const midAt = (z: AtmZone, x: number) => (yAt(R[z], x) + yAt(below(z) ?? R[z] - 80, x)) / 2

/** The labels alternate left and right of the drawing (the icons sit on the other side). */
const LABEL_X: Record<Exclude<AtmZone, 'tierra'>, number> = { troposfera: 300, estratosfera: 700, mesosfera: 300, termosfera: 700, exosfera: 300 }

const FILL: Record<AtmZone, string> = {
  tierra: '#86efac', troposfera: '#c7ecff', estratosfera: '#93cdf5', mesosfera: '#a5b0f4', termosfera: '#f5a9c4', exosfera: '#6b5fc4',
}

const STARS: [number, number, number][] = [[40, 30, 3], [130, 64, 2.5], [230, 22, 2], [360, 12, 2.5], [520, 10, 2], [640, 16, 3], [770, 12, 2],
  [880, 30, 3], [960, 62, 2.5], [70, 92, 2], [930, 104, 2]]

function Star({ x, y, r, delay = 0 }: { x: number; y: number; r: number; delay?: number }) {
  return <circle className={s.twinkle} style={{ animationDelay: `${delay}s` }} cx={x} cy={y} r={r} fill="#fef9c3" />
}

export function AtmosphereArt({ show = 'all', focus = null, labels, slot, title }: ScienceArtProps<AtmZone>) {
  const raw = useId()
  const tid = 'atm' + raw.replace(/[^a-zA-Z0-9]/g, '')
  const on = (z: AtmZone) => show === 'all' || show.includes(z)
  const zone = (z: AtmZone, children: React.ReactNode) => (
    <g key={z} className={s.zone} data-zone={z} data-on={on(z)} data-focus={focus === z ? 'true' : undefined}>
      <path d={bandPath(z)} fill={z === 'exosfera' ? `url(#${tid}x)` : FILL[z]} stroke={INK} strokeWidth={3}
        data-band={z} data-top={f(yAt(R[z], CX))} data-bottom={f(below(z) === null ? H : yAt(below(z)!, CX))} />
      {children}
    </g>
  )

  // Where the icons go: the middle of their layer at their x.
  const cloudY = midAt('troposfera', 660)
  const gotita = { x: 820, y: midAt('troposfera', 820) }
  const umbrella = { x: 190, y: midAt('estratosfera', 190) }
  // Near the bottom of its layer: the big planes fly in the low stratosphere, under the ozone.
  const plane = { x: 420, y: yAt(R.troposfera + 30, 420) }
  const meteor = { x: 800, y: midAt('mesosfera', 800) }
  const aurora = { x: 180, y: midAt('termosfera', 180) }
  const station = { x: 440, y: midAt('termosfera', 440) }
  const satellite = { x: 780, y: midAt('exosfera', 780) }

  return (
    <div className={s.root}>
      <svg className={s.svg} viewBox={`0 0 ${W} ${H}`} role="img" aria-labelledby={tid} strokeLinejoin="round">
        <title id={tid}>{title}</title>
        <defs>
          {/* The exosphere fades into space: the air runs out little by little. */}
          <linearGradient id={tid + 'x'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={FILL.exosfera} stopOpacity={0.25} />
            <stop offset="1" stopColor={FILL.exosfera} />
          </linearGradient>
          <linearGradient id={tid + 'm'} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fde68a" stopOpacity={0} />
            <stop offset="1" stopColor="#fb923c" />
          </linearGradient>
          <linearGradient id={tid + 'a'} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#c084fc" stopOpacity={0.9} />
            <stop offset="1" stopColor="#4ade80" stopOpacity={0.2} />
          </linearGradient>
        </defs>

        {/* Space (always on): dark, with stars. */}
        <rect x={0} y={0} width={W} height={H} fill="#1e1b4b" />
        {STARS.map(([x, y, r], i) => <Star key={i} x={x} y={y} r={r} delay={(i % 4) * 0.6} />)}

        {zone('exosfera', (
          <g>
            {[[120, 120], [560, 60], [470, 92], [930, 150]].map(([x, y], i) => <Star key={i} x={x} y={y} r={2.2} delay={i * 0.5} />)}
            <g transform={`translate(${satellite.x} ${satellite.y}) rotate(-12)`}>
              <rect x={-62} y={-11} width={42} height={22} rx={3} fill="#3b82f6" stroke={INK} strokeWidth={3} />
              <rect x={20} y={-11} width={42} height={22} rx={3} fill="#3b82f6" stroke={INK} strokeWidth={3} />
              <path d="M-48,-11 V11 M-34,-11 V11 M34,-11 V11 M48,-11 V11" stroke="#bfdbfe" strokeWidth={2} />
              <line x1={-20} y1={0} x2={20} y2={0} stroke={INK} strokeWidth={4} />
              <rect x={-14} y={-16} width={28} height={32} rx={5} fill="#facc15" stroke={INK} strokeWidth={3} />
              <path d="M0,-16 V-28" stroke={INK} strokeWidth={3} strokeLinecap="round" />
              <circle cx={0} cy={-30} r={4} fill="#f87171" stroke={INK} strokeWidth={2} />
            </g>
          </g>
        ))}

        {zone('termosfera', (
          <g>
            {/* Aurora: curtains of light. */}
            {[0, 1, 2, 3, 4].map((i) => (
              <path key={i} className={s.aurora} style={{ animationDelay: `${i * 0.4}s` }}
                d={`M${aurora.x - 90 + i * 40},${aurora.y - 26} q10,18 0,30 t0,24`} fill="none" stroke={`url(#${tid}a)`} strokeWidth={16} strokeLinecap="round" />
            ))}
            <g transform={`translate(${station.x} ${station.y})`}>
              <rect x={-58} y={-20} width={30} height={14} fill="#60a5fa" stroke={INK} strokeWidth={2.5} />
              <rect x={-58} y={6} width={30} height={14} fill="#60a5fa" stroke={INK} strokeWidth={2.5} />
              <rect x={28} y={-20} width={30} height={14} fill="#60a5fa" stroke={INK} strokeWidth={2.5} />
              <rect x={28} y={6} width={30} height={14} fill="#60a5fa" stroke={INK} strokeWidth={2.5} />
              <line x1={-43} y1={-6} x2={-43} y2={6} stroke={INK} strokeWidth={3} />
              <line x1={43} y1={-6} x2={43} y2={6} stroke={INK} strokeWidth={3} />
              <line x1={-43} y1={0} x2={43} y2={0} stroke={INK} strokeWidth={4} />
              <rect x={-18} y={-10} width={36} height={20} rx={8} fill="#f1f5f9" stroke={INK} strokeWidth={3} />
              <circle cx={-6} cy={0} r={3.5} fill="#38bdf8" stroke={INK} strokeWidth={1.5} />
              <circle cx={6} cy={0} r={3.5} fill="#38bdf8" stroke={INK} strokeWidth={1.5} />
            </g>
          </g>
        ))}

        {zone('mesosfera', (
          <g>
            {/* A shooting star burning up: a little rock from space, with its fiery tail. */}
            <g className={s.meteor}>
              <path d={`M${meteor.x - 150},${meteor.y - 26} L${meteor.x},${meteor.y - 6} L${meteor.x},${meteor.y + 6} Z`} fill={`url(#${tid}m)`} />
              <path d={`M${meteor.x},${meteor.y - 14} l4,9 10,1 -8,6 3,10 -9,-6 -9,6 3,-10 -8,-6 10,-1 Z`} fill="#fde047" stroke={INK} strokeWidth={2.5} />
              {[[18, -14], [22, 10], [8, 20]].map(([dx, dy]) => (
                <circle key={`${dx}${dy}`} cx={meteor.x + dx} cy={meteor.y + dy} r={2.5} fill="#fb923c" />
              ))}
            </g>
          </g>
        ))}

        {zone('estratosfera', (
          <g>
            {/* The ozone layer: a soft stripe across the layer, and its umbrella. */}
            <path d={`M${arc(R.estratosfera - 10)}`} fill="none" stroke="#e9d5ff" strokeWidth={9} strokeDasharray="22 12" opacity={0.85} />
            <g transform={`translate(${umbrella.x} ${umbrella.y + 4})`}>
              <path d="M0,-6 V22 q0,8 -8,8 q-7,0 -7,-7" fill="none" stroke={INK} strokeWidth={4} strokeLinecap="round" />
              <path d="M-38,-6 A38,30 0 0 1 38,-6 Q28,-14 19,-6 Q10,-14 0,-6 Q-10,-14 -19,-6 Q-28,-14 -38,-6 Z" fill="#c084fc" stroke={INK} strokeWidth={3.5} />
              <path d="M0,-36 V-6 M-19,-6 Q-14,-26 0,-36 M19,-6 Q14,-26 0,-36" fill="none" stroke="#7e22ce" strokeWidth={2.5} />
            </g>
            <g transform={`translate(${plane.x} ${plane.y})`}>
              <path d="M-50,0 Q-48,-10 -30,-10 H34 Q50,-10 52,0 Q50,8 34,8 H-30 Q-48,8 -50,0 Z" fill="#fff" stroke={INK} strokeWidth={3} />
              <path d="M-36,-9 L-48,-28 H-38 L-20,-9 Z" fill="#f87171" stroke={INK} strokeWidth={2.5} />
              <path d="M-6,2 L-22,24 H-10 L14,2 Z" fill="#cbd5e1" stroke={INK} strokeWidth={2.5} />
              {[-14, -2, 10, 22].map((x) => <circle key={x} cx={x} cy={-2} r={2.6} fill="#38bdf8" />)}
              <path d="M40,-6 Q47,-6 49,-1 H40 Z" fill="#38bdf8" />
            </g>
          </g>
        ))}

        {zone('troposfera', (
          <g>
            {/* A cloud with rain, and Gotita waving. */}
            <path d={`M${f(606)},${f(cloudY + 6)} a16,16 0 0 1 8,-28 a22,22 0 0 1 40,-10 a20,20 0 0 1 36,6 a16,16 0 0 1 8,32 Z`}
              fill="#fff" stroke={INK} strokeWidth={3.5} />
            {[[628, 14], [652, 22], [676, 14], [700, 22]].map(([x, dy], i) => (
              <path key={x} className={s.drop} style={{ animationDelay: `${i * 0.35}s` }} transform={`translate(${x} ${f(cloudY + dy)}) scale(0.7)`}
                d="M0,-11 C7,-2 8,5 0,8 C-8,5 -7,-2 0,-11 Z" fill="#60a5fa" stroke={INK} strokeWidth={2.5} />
            ))}
            <g transform={`translate(${gotita.x} ${f(gotita.y + 4)})`}>
              <path d="M0,-22 C13,-5 15,8 0,13 C-15,8 -13,-5 0,-22 Z" fill="#60a5fa" stroke={INK} strokeWidth={3} />
              <circle cx={-4.5} cy={0} r={2} fill={INK} />
              <circle cx={4.5} cy={0} r={2} fill={INK} />
              <path d="M-4,5 Q0,8.5 4,5" fill="none" stroke={INK} strokeWidth={2} strokeLinecap="round" />
              <path d="M11,-2 q9,-6 8,-14" fill="none" stroke={INK} strokeWidth={3} strokeLinecap="round" />
            </g>
          </g>
        ))}

        {zone('tierra', (
          <g>
            {/* The sea on both sides and land with trees and a little house in the middle: Lumi and {pet} stand on it. */}
            <path d={`M0,${f(yAt(R.tierra, 0) + 8)} Q110,${f(yAt(R.tierra, 110) + 6)} 170,${f(yAt(R.tierra, 170) + 30)} T260,${H} H0 Z`} fill="#38bdf8" stroke={INK} strokeWidth={3} />
            <path d={`M${W},${f(yAt(R.tierra, W) + 8)} Q890,${f(yAt(R.tierra, 890) + 6)} 830,${f(yAt(R.tierra, 830) + 30)} T740,${H} H${W} Z`} fill="#38bdf8" stroke={INK} strokeWidth={3} />
            {[[560, 0.9], [610, 0.85], [660, 1.1]].map(([x, k]) => {
              const y = yAt(R.tierra, x)
              return (
                <g key={x} transform={`translate(${x} ${f(y + 4)}) scale(${k})`}>
                  <rect x={-4} y={-14} width={8} height={16} fill="#a16207" stroke={INK} strokeWidth={2.5} />
                  <circle cx={0} cy={-24} r={15} fill="#22c55e" stroke={INK} strokeWidth={3} />
                </g>
              )
            })}
            <g transform={`translate(480 ${f(yAt(R.tierra, 480) + 4)})`}>
              <rect x={-20} y={-24} width={40} height={26} fill="#fde68a" stroke={INK} strokeWidth={3} />
              <path d="M-26,-22 L0,-44 L26,-22 Z" fill="#f87171" stroke={INK} strokeWidth={3} />
              <rect x={-6} y={-12} width={12} height={14} fill="#a16207" stroke={INK} strokeWidth={2} />
            </g>
          </g>
        ))}

        {/* The focus ring goes outside the zone groups: it does not inherit their dimming. */}
        {focus && <path className={s.ring} data-ring={focus} d={bandPath(focus)} />}
      </svg>

      {ATM_LABEL_ZONES.map((z) => {
        const text = labels?.[z]
        const extra = slot?.(z)
        if (!text && !extra) return null
        const x = LABEL_X[z as keyof typeof LABEL_X]
        return (
          // A name and a gap together (after a mistake) go side by side: stacked, they would spill into the next layer.
          <div key={z} className={clsx(s.label, text && extra && s.labelRow)} data-label-zone={z} style={{ left: `${(x / W) * 100}%`, top: `${(midAt(z, x) / H) * 100}%` }}>
            {/* The initial stands out: it is the word of «Tres Elefantes Miran Tus Estrellas». */}
            {text && <span className={s.name}><b className={s.initial} data-initial>{text.charAt(0)}</b>{text.slice(1)}</span>}
            {extra}
          </div>
        )
      })}
    </div>
  )
}
