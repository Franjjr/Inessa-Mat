import { Pace } from '../feedback/Pace'
import { pace } from '../feedback/logic'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Character, CompanionArt, StarIcon, WorldBackground } from '@/art'
import { speech } from '@/audio'
import { updateProgress, useActiveChild, useProgress } from '@/data'
import type { ChildProfile } from '@/types'
import { BackButton, Button, Screen, Spinner } from '@/ui'
import { GameHostProvider } from '../host/GameHost'
import { Objects } from './Objects'
import { hashString } from '@/engine/rng'
import { localDay } from '@/content/progression'
import { scenes } from './scenes'
import { challenge, evidence, evidenceKey, history, signs, solution, type Operation } from './logic'
import s from './misterio.module.css'

export default function MysteryScreen() {
  const { child, loading } = useActiveChild()
  const progress = useProgress(child?.id)
  if (loading || (child && !progress)) return <Spinner />
  if (!child || !progress || (child.grade !== 3 && child.grade !== 4)) return <Navigate to="/play" replace />
  return <GameHostProvider activity="misterio"><Adventure key={child.id} child={child} grade={child.grade} flags={progress.flags} /></GameHostProvider>
}

function Adventure({ child, grade, flags }: { child: ChildProfile; grade: number; flags: Record<string, boolean> }) {
  const navigate = useNavigate()
  const [offset,setOffset]=useState(()=>pace(flags,grade,'detectives',new Date()))
  const [round, setRound] = useState(() => challenge(grade, history(flags, grade), hashString(child.id + ':' + Date.now()),offset))
  const forest = grade === 3
  const [index, setIndex] = useState(0)
  const [step, setStep] = useState<'data' | 'choose' | 'why' | 'calc' | 'solved' | 'end'>(round.noise ? 'data' : 'choose')
  const [drawing, setDrawing] = useState(false)
  const [note, setNote] = useState('')
  const [answer, setAnswer] = useState('')
  const [saving, setSaving] = useState(false)
  const result = useRef([true, true, true])
  const locked = useRef(false)
  const { story, question, a, b, op, reason, hint, unit } = round
  const expected = solution(round)
  const pet = child.companion
  const { title, icon } = scenes[round.scene]
  const equation = `${a} ${signs[op]} ${b}`
  const finish = op === 'multiplicar' ? `Si añades otro grupo de ${b} ${unit}, ¿qué cambia en el resultado?`
    : `Inventa otra historia con ${a} y ${b} en la que haya que ${op === 'sumar' ? 'restar' : 'sumar'}. ¿Qué cambiarías?`
  const leave = () => navigate('/play', { replace: true, state: { view: 'math' } })
  useEffect(() => {
    window.scrollTo(0, 0)
    return () => speech.stop()
  }, [step, index, round])

  function assist(message: string) {
    result.current[step === 'choose' || step === 'data' ? 0 : step === 'why' ? 1 : 2] = false
    setDrawing(step !== 'data')
    setNote(message)
  }
  function choose(choice: Operation) {
    if (choice !== op) {
      assist(hint)
      return
    }
    setDrawing(false)
    setStep('why')
    setNote('')
  }
  function check() {
    if (!answer) return setNote('Escribe un número antes de comprobar.')
    if (Number(answer) !== expected) {
      assist(['more', 'fewer', 'gap'].includes(round.form) ? 'Mira las barras. ¿Buscas una cantidad o la diferencia?' : op === 'multiplicar' ? 'Cuenta una fila cada vez. Toca «Contar por grupos».' : 'Mira el dibujo. Cada fila completa tiene diez. Comprueba también la última.')
      setAnswer('')
      return
    }
    setNote('')
    setStep('solved')
  }
  function begin(nextRound: typeof round, number: number) {
    result.current = [true, true, true]
    setRound(nextRound)
    setIndex(number)
    setStep(nextRound.noise ? 'data' : 'choose')
    setDrawing(false)
    setAnswer('')
    setNote('')
  }
  async function next() {
    if (locked.current) return
    locked.current = true
    setSaving(true)
    try {
      const now = new Date()
      const last = index === 2 && !round.follow
      const record = evidence(round, localDay(now), result.current, last)
      const key = evidenceKey(grade, now.getTime(), { ...record, relaxed: offset < 0 })
      const updated = await updateProgress(child.id, p => ({ ...p, flags: { ...p.flags, [key]: true } }))
      if (round.follow) begin(round.follow, index)
      else if (!last) begin(challenge(grade, history(updated.flags, grade), hashString(child.id + key),offset), index + 1)
      else {
        setStep('end')
        setNote('')
      }
    } catch {
      setNote('No se ha podido guardar. Toca otra vez para continuar.')
    } finally {
      locked.current = false
      setSaving(false)
    }
  }
  const ignore = '¿Qué número no necesitas?'
  const dataHint = `Fíjate en lo que cuenta cada número. ¿Cuál no te ayuda a contar ${unit}?`
  const lines = step === 'end' ? finish : [story, question, step === 'data' ? ignore : step === 'choose' ? '¿Qué operación usarías?' : step === 'why' ? '¿Por qué? ' + round.explanations.join(' ') : reason, note || (offset < 0 && step === 'choose' ? hint : '')].join(' ')
  return (
    <Screen className={s.page}>
      <WorldBackground id={forest ? 'forest' : 'home'} vividness={0.75} />
      <header className={s.top}>
        <BackButton variant="exit" onClick={leave} />
        <h1><span aria-hidden>{icon} </span>{title}</h1>
        <Button size="sm" variant="secondary" onClick={() => void speech.say(lines, { interrupt: true, force: true })}>Escuchar</Button>
      </header>
      <section className={s.book}>
        <div className={s.scene}>
          <div className={s.stars} aria-label={`Reto ${index + 1} de 3`}>
            {[0, 1, 2].map(n => <StarIcon size={34} key={n} filled={n < index || (n === index && !round.follow && (step === 'solved' || step === 'end'))} />)}
          </div>
          {step === 'end' ? <>
            <CompanionArt species={pet.species} colorway={pet.colorway} equipped={pet.equipped} animated size={170} />
            <h2>¡Lo conseguimos, {child.nickname}!</h2>
          </> : <>
            <div className={s.speaker}>
              <Character id="owl" size={88} pose={step === 'solved' ? 'cheer' : 'talk'} animated />
              <b>Reto {index + 1} de 3{round.follow ? ' · Paso 1' : round.form === 'second' ? ' · Paso 2' : ''}</b>
            </div>
            <p>{story}</p>
            {offset < 0 && !note && step === 'choose' && <p>{hint}</p>}
            <h2>{question}</h2>
            {(drawing || step === 'solved') ? <Objects onCount={() => { result.current[2] = false }} key={round.form + index} round={round} solved={step === 'solved'} /> :
              <button className={s.link} onClick={() => assist(step === 'data' ? dataHint : step !== 'calc' ? hint : reason)}>{step === 'data' ? 'Pedir una pista' : 'Ver una pista con dibujos'}</button>}
          </>}
        </div>
        <div className={s.work}>
          {step === 'data' && <>
            <h2>{ignore}</h2>
            <div className={s.actions}>
              {round.quantities?.map(q => <Button key={q} variant="secondary" onClick={() => {
                if (q !== round.noise) return assist(dataHint)
                setNote('')
                setStep('choose')
              }}>{q}</Button>)}
            </div>
          </>}
          {step === 'choose' && <>
            <h2>¿Qué operación usarías?</h2>
            {round.options.map(choice => <button key={choice} className={s.op} onClick={() => choose(choice)}>
              <span aria-hidden>{signs[choice]}</span>{choice[0].toUpperCase() + choice.slice(1)}
            </button>)}
          </>}
          {step === 'why' && <>
            <h2>¿Por qué quieres {op}?</h2>
            {round.explanations.map(option => <button key={option} className={s.why} onClick={() => {
              if (option !== reason) return assist(hint)
              setNote('')
              setDrawing(false)
              setStep('calc')
            }}>{option}</button>)}
          </>}
          {step === 'calc' && <>
            <strong>{reason}</strong>
            <form onSubmit={e => { e.preventDefault(); check() }}>
              <label className={s.sum}>{equation} =
                <input aria-label="Resultado" placeholder="?" value={answer} inputMode="none" autoComplete="off"
                  onChange={e => setAnswer(e.target.value.replace(/\D/g, '').slice(0, 3))} />
              </label>
              <div className={s.pad}>
                {'1234567890'.split('').map(d => <button type="button" key={d} onClick={() => setAnswer((answer + d).slice(0, 3))}>{d}</button>)}
              </div>
              <div className={s.actions}>
                <Button variant="secondary" size="sm" onClick={() => setAnswer(answer.slice(0, -1))}>Borrar</Button>
                <Button type="submit" variant="success">Comprobar</Button>
              </div>
            </form>
          </>}
          {step === 'solved' && <>
            <h2>{equation} = {expected}</h2>
            <p>{reason}</p>
            <strong>¡{expected} {unit}!</strong>
            <Button disabled={saving} onClick={() => void next()}>{round.follow ? 'Segundo paso' : index < 2 ? 'Otro reto' : 'Terminar'}</Button>
          </>}
          {step === 'end' && <>
            <h2>Cuéntaselo a {pet.name}</h2>
            <p>{finish}</p>
            <Pace area="detectives" grade={grade} childId={child.id} onChange={setOffset}/>
            <Button variant="secondary" onClick={() => begin(challenge(grade, history(flags, grade), hashString(child.id + ':' + Date.now()),offset), 0)}>Otros tres retos</Button>
            <Button onClick={leave}>Volver al inicio</Button>
          </>}
          {note && <p className={s.note} role="status">{note}</p>}
        </div>
      </section>
    </Screen>
  )
}
