/* The answer bar of the facts views (FactView, MissingFactorView, SkipCountView, DoubleChainView, FactFamilyView):
   «Pista» and the one «✓ Comprobar» of the screen, in the same bar the other views have (AnswerBar), so the exercise
   layout puts it in the same place. These views grade by themselves (a flow with its own tries and clues), so the bar
   has no «Siguiente»: when the exercise is done, the screen around it moves on. While the bar is mounted the writing
   pads hide their own ✓; a tap on «Comprobar» right after writing first reads the pending ink (as AnswerBar does). */
import clsx from 'clsx'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Button } from '@/ui'
import { useInkStoreState } from '@/ink/hooks'
import { MISSING_NUMBER, MISSING_UNREAD, READ_PAUSE_MS } from '../groups/AnswerBar'
import s from '../groups/AnswerBar.module.css'

export interface FactViewBarProps {
  /** Show the hint button. */
  allowHints: boolean
  hintsShown: number
  hintsTotal: number
  canHint: boolean
  onHint: () => void
  /** Runs the view's own check (the same path as Enter). */
  onCheck: () => void
  /** There is something written to check. */
  canCheck: boolean
  /** The exercise is finished: no more checking. */
  done: boolean
  /** What a tap on Comprobar says while nothing is written (default «Escribe el número en la casilla.»). */
  missing?: string
}

export function FactViewBar({ allowHints, hintsShown, hintsTotal, canHint, onHint, onCheck, canCheck, done, missing = MISSING_NUMBER }: FactViewBarProps) {
  const store = useInkStoreState()
  useEffect(() => store.mountBar(), [store])
  const [reading, setReading] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])
  // The view's check of the latest render: after reading the ink, the digits just read are in its state.
  const checkRef = useRef(onCheck)
  useLayoutEffect(() => { checkRef.current = onCheck })

  const busy = store.isBusy()
  const unread = store.hasUnread()
  // Comprobar is never a dead button: with nothing written a tap says what is missing; ink that could not be read is
  // asked about (the same question a check asks).
  const [nudge, setNudge] = useState(0)
  const runCheck = () => {
    if (reading) return
    if (!canCheck && !store.isBusy()) {
      if (store.hasUnread() && store.requestConfirm()) return
      setNudge((n) => n + 1)
      return
    }
    setNudge(0)
    if (!store.flushInk()) { onCheck(); return }
    setReading(true)
    timer.current = setTimeout(() => {
      timer.current = null
      setReading(false)
      checkRef.current()
    }, READ_PAUSE_MS)
  }
  const checkable = canCheck || busy
  const waiting = !checkable && !unread
  if (nudge > 0 && checkable) setNudge(0)

  return (
    <div className={s.bar} role="group" aria-label="Respuesta">
      <div className={s.side}>
        {allowHints && (
          <Button variant="secondary" size="md" onClick={onHint} disabled={!canHint}>
            {`💡 Pista ${hintsShown} de ${hintsTotal}`}
          </Button>
        )}
      </div>
      <div className={s.message} aria-live="polite">
        {nudge > 0 && !checkable && <p key={`falta${nudge}`} className={clsx(s.bubble, s.clue)} data-falta="">{unread ? MISSING_UNREAD : missing}</p>}
      </div>
      <div className={s.side}>
        {!done && (
          <Button
            variant="success" size="lg" onClick={runCheck} disabled={reading}
            aria-disabled={waiting || undefined} className={clsx(waiting && s.waiting)} aria-busy={reading || busy || undefined}
          >
            {reading || busy ? 'Leyendo…' : '✓ Comprobar'}
          </Button>
        )}
      </div>
    </div>
  )
}
