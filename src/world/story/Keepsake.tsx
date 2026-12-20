import { useEffect, useRef, useState } from 'react'
import { Character, CompanionArt, WorldBackground } from '@/art'
import { speech } from '@/audio'
import { updateProgress } from '@/data'
import type { BackgroundId, ChildProfile } from '@/types'
import { Button, Screen } from '@/ui'
import { giftKey, memories } from './keepsakes'
import s from './Keepsake.module.css'

export function Charm({ kind }: { kind: string }) {
  const shape: Record<string, React.ReactNode> = {
    leaf: (
      <>
        <path fill="#8fe598" d="M12 52Q1 8 55 8Q57 55 12 52Z" />
        <path d="M6 59L42 22M22 43V26M33 33h12" fill="none" />
      </>
    ),
    flower: (
      <>
        <path
          fill="#ff8abb"
          d="M20 17C17 -1 46 -1 44 17C65 10 69 37 51 39C65 59 38 68 32 49C25 69 -1 55 13 39C-5 36 2 10 20 17Z"
        />
        <circle cx="32" cy="31" r="11" />
      </>
    ),
    note: <path fill="#bd9aff" d="M21 13L55 6V43A11 9 0 1 1 48 35V20L28 25V50A11 9 0 1 1 21 42Z" />,
    drop: <path fill="#72dffa" d="M32 4Q6 32 11 44A22 22 0 0 0 53 44Q58 32 32 4Z" />,
    star: <path d="M32 3L41 22L61 25L47 39L50 59L32 50L14 59L17 39L3 25L23 22Z" />,
    heart: <path fill="#ff8090" d="M32 59C-27 21 17 -8 32 18C47 -8 91 21 32 59Z" />,
    flake: (
      <g stroke="#37639f" strokeWidth="5">
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path key={a} transform={`rotate(${a} 32 32)`} d="M32 32V5M23 10L32 19L41 10" fill="none" />
        ))}
      </g>
    ),
    fish: (
      <>
        <path fill="#ffac64" d="M17 33L4 18V48L17 37Q37 63 61 34Q38 4 17 33Z" />
        <circle cx="45" cy="31" r="2" fill="#362549" />
      </>
    ),
    shell: (
      <>
        <path fill="#f3a5de" d="M24 55L4 29Q1 16 15 18Q16 4 32 11Q46 4 49 18Q64 16 60 29L40 55Z" />
        <path d="M15 18L28 50M32 11V50M49 18L36 50" fill="none" />
      </>
    ),
    flame: <path fill="#ff965a" d="M14 24L21 31Q35 17 24 4Q47 11 44 29L51 19C80 71 -2 73 14 24Z" />,
    gem: (
      <>
        <path fill="#82eada" d="M4 23L17 8H47L60 23L32 57Z" />
        <path d="M4 23H60M32 57L20 23L32 8L44 23Z" fill="none" />
      </>
    ),
    moon: <path d="M43 6A27 27 0 1 0 59 43Q19 46 43 6Z" />,
  }
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      fill="#ffdc68"
      stroke="#362549"
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {shape[kind]}
    </svg>
  )
}

export function Garland({ kind }: { kind: string }) {
  return (
    <div className={s.arc} aria-hidden="true">
      <svg viewBox="0 0 600 90" preserveAspectRatio="none">
        <path d="M0 4Q300 150 600 4" stroke="#53335f" strokeWidth="4" fill="none" />
      </svg>
      {Array.from({ length: 7 }, (_, i) => (
        <span
          key={i}
          style={{
            left: (i + 1) * 12.5 + '%',
            top: 4 + 325 * ((i + 1) / 8) * (1 - (i + 1) / 8) + '%',
            animationDelay: i * 0.13 + 's',
          }}
        >
          <Charm kind={kind} />
        </span>
      ))}
    </div>
  )
}

export function Keepsake({
  id,
  child,
  background,
  close,
}: {
  id: string
  child: ChildProfile
  background: BackgroundId
  close: () => void
}) {
  const { host, prompt, gifts } = memories[id]
  const [picked, setPicked] = useState<number>()
  const [error, setError] = useState(false)
  const [saving, setSaving] = useState(false)
  const lock = useRef(false)
  const chosen = picked === undefined ? undefined : gifts[picked]
  const line = chosen ? chosen[2] : prompt
  const read = chosen ? line : line + ' ' + gifts.map((g) => g[0]).join(' o ')
  const auto = child.settings.voice && child.settings.storyVoice !== false
  useEffect(() => {
    if (auto) void speech.say(read, { voice: 'guardian', interrupt: true })
    return () => speech.stop()
  }, [read, auto])
  async function pick(i: number) {
    if (lock.current) return
    lock.current = true
    setSaving(true)
    setError(false)
    const key = giftKey(child.grade!, id, i)
    try {
      await updateProgress(child.id, (p) => ({ ...p, flags: { ...p.flags, [key]: true } }))
      setPicked(i)
    } catch {
      setError(true)
    } finally {
      lock.current = false
      setSaving(false)
    }
  }
  return (
    <Screen className={s.wrap}>
      <WorldBackground id={background} vividness={1} />
      {chosen && <Garland kind={chosen[1]} />}
      <div className={s.friends}>
        <Character id={host} pose={chosen ? 'cheer' : 'think'} size={220} animated />
        <CompanionArt {...child.companion} pose={chosen ? 'happy' : 'surprised'} size={210} animated flip />
      </div>
      <section className={s.card}>
        <h2>{chosen ? chosen[0] : 'Un recuerdo para este mundo'}</h2>
        <p aria-live="polite">{line}</p>
        {error && <p role="alert">No se pudo guardar. Puedes volver a elegir.</p>}
        <div className={s.choices}>
          {chosen ? (
            <Button onClick={close}>Continuar ›</Button>
          ) : (
            gifts.map(([label, kind], i) => (
              <button disabled={saving} key={kind} onClick={() => void pick(i)}>
                <Charm kind={kind} />
                {label}
              </button>
            ))
          )}
        </div>
        <div className={s.controls}>
          <button onClick={() => void speech.say(read, { voice: 'guardian', interrupt: true, force: true })}>
            Escuchar
          </button>
          {!chosen && (
            <button disabled={saving} onClick={close}>
              Ahora no
            </button>
          )}
        </div>
      </section>
    </Screen>
  )
}
