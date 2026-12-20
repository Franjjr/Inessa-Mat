/* StoryPlayer: plays a StoryDef scene by scene. Each tap (or Enter / arrow key) shows the next line; the story ends
   after the last one. Characters come from @/art, backgrounds from WorldBackground, lines go through renderTemplate
   so the child hears and reads their own name. Also used for the prologue, world arrivals, rescues and the finale. */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import clsx from 'clsx'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import { Character, CompanionArt, Predicament, WorldBackground } from '@/art'
import { FALLBACK_CHILD_NAME, renderTemplate, templateContext, type TemplateContext } from '@/content'
import { sfx, speech } from '@/audio'
import { parseMixed, plainMixed, sayMixed, type SpanishVoice } from '@/audio/sayMixed'
import { useActiveChild } from '@/data'
import { hasArt, ScienceArt } from '@/activities/views/ciencias/ScienceArt'
import type { CharacterId, Pose, SfxName, SpeechOptions, StoryDef, StoryLine, StoryScene } from '@/types'
import type { StoryPlayerProps } from '../contracts'
import { BackButton, Button } from '@/ui'
import { Keepsake } from './Keepsake'
import { MathScene } from './MathScene'
import s from './StoryPlayer.module.css'

/** Names shown above the bubbles (the companion and the child are named from the child's profile). */
const SPEAKER_NAMES: Partial<Record<CharacterId, string>> = {
  lumi: 'Lumi',
  borron: 'Borrón',
  owl: 'El Búho Sabio',
  frog: 'La Rana Saltarina',
  ladybug: 'La Reina Mariquita',
  polarbear: 'La osa Nieve',
  octopus: 'Octavio',
  fairy: 'Hada Iris',
  dragon: 'Chispa',
  queen: 'La Reina Aurora',
}

const SPEAKER_VOICE: Partial<Record<CharacterId, NonNullable<SpeechOptions['voice']>>> = {
  lumi: 'lumi',
  borron: 'guardian',
  owl: 'guardian', frog: 'guardian', ladybug: 'guardian', polarbear: 'guardian',
  octopus: 'guardian', fairy: 'guardian', dragon: 'guardian', queen: 'guardian',
  companion: 'companion',
  narrator: 'narrator',
}

const POSITION_LEFT: Record<StoryScene['cast'][number]['position'], string> = {
  left: '20%', center: '50%', right: '80%',
}

/** One tap = one beat: a line, or an empty scene that only changes the picture. */
interface Beat {
  scene: number
  line: StoryLine | null
}

function buildBeats(story: StoryDef): Beat[] {
  return story.scenes.flatMap((scene, i): Beat[] =>
    scene.lines.length ? scene.lines.map((line) => ({ scene: i, line })) : [{ scene: i, line: null }],
  )
}

function contextOf(child: ReturnType<typeof useActiveChild>['child']): TemplateContext {
  return child
    ? templateContext(child)
    : { childName: FALLBACK_CHILD_NAME, childGender: 'm', petName: 'Bigotes', petGender: 'm', petSpecies: 'cat' }
}

/** Stage figures scale with the height of the screen so phones and tablets both fit. */
function useFigureSize(): number {
  const [h, setH] = useState(() => (typeof window === 'undefined' ? 800 : window.innerHeight))
  useEffect(() => {
    const onResize = () => setH(window.innerHeight)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return Math.round(Math.min(300, Math.max(150, h * 0.34)))
}

/** With a drawing on stage the characters shrink to a small row at the bottom. */
const smallFigure = (figure: number): number => Math.round(Math.max(64, figure * 0.4))

export default function StoryPlayer(props: StoryPlayerProps) {
  const { child } = useActiveChild()
  const [finished, setFinished] = useState('')
  const { story, onDone, onSkip } = props
  const world = /^(w[1-8])-rescue$/.exec(story.id)?.[1]
  if (!world || !child || (child.grade !== 3 && child.grade !== 4)) return <Dialogue {...props} />
  if (finished === story.id) return <Keepsake id={world} child={child} background={story.scenes[0].background} close={onDone} />
  return <Dialogue key={story.id} {...props} onSkip={onSkip ?? onDone} onDone={() => setFinished(story.id)} />
}

function Dialogue({ story, onDone, onSkip, onExit }: StoryPlayerProps) {
  const { child } = useActiveChild()
  const ctx = useMemo(() => contextOf(child), [child])
  const beats = useMemo(() => buildBeats(story), [story])
  const figure = useFigureSize()
  const [index, setIndex] = useState(0)
  /** The option chosen on a predict line (reset on every beat). */
  const [compare, setCompare] = useState(false)
  const [picked, setPicked] = useState<number | null>(null)
  const doneRef = useRef(false)

  const beat = beats[index]
  const scene: StoryScene | undefined = story.scenes[beat?.scene ?? 0]
  const line = beat?.line ?? null
  const voiceOn = child?.settings.voice ?? false
  // The adult can let the child read the stories: then nothing is read automatically, but «Escuchar» still works.
  const autoRead = voiceOn && child?.settings.storyVoice !== false
  const companion = child?.companion
  const sceneCount = story.scenes.length

  const finish = () => {
    if (doneRef.current) return
    doneRef.current = true
    onDone()
  }

  /** «Saltar» ends the story like its end, unless the host asks for the skip apart (a skipped story gives no star). */
  const skip = () => {
    if (doneRef.current) return
    doneRef.current = true
    const end = onSkip ?? onDone
    end()
  }

  const [talking, setTalking] = useState(false)
  // Each reading gets a number so an old one finishing does not switch the «Parar» of a newer one off.
  const reading = useRef(0)

  /** `asked`: the child pressed «Escuchar», so it speaks even when the voice setting is off. */
  const speakLine = (asked = false, override?: string) => {
    if (!line) return
    const plain = override ?? renderTemplate(line.text, ctx).replace(/^—\s*/, '')
    const voice = line.speaker === 'companion' ? 'companion' : SPEAKER_VOICE[line.speaker] ?? 'narrator'
    // English between asterisks («*Hello!*») is said by the English voice; the rest by the speaker (see sayMixed.ts).
    const parts = parseMixed(plain)
    const said = parts
      ? sayMixed(parts, { spanish: voice as SpanishVoice, interrupt: true, force: asked })
      : speech.say(plain, { voice, interrupt: true, force: asked })
    const mine = ++reading.current
    setTalking(true)
    void said.catch(() => undefined).finally(() => {
      if (reading.current === mine) setTalking(false)
    })
  }

  const stopLine = () => {
    reading.current += 1
    speech.stop()
    setTalking(false)
  }

  const predict = line?.predict
  /** What the reveal says: «¡Eso es!» or «¡Mira!» (a guess is not a near miss) and then the explanation. */
  const revealOf = (i: number) => `${i === predict?.answer ? '¡Eso es! ' : '¡Mira! '}${predict ? renderTemplate(predict.reveal, ctx) : ''}`
  const revealText = predict && picked !== null ? revealOf(picked) : null

  const choose = (i: number) => {
    if (!predict || picked !== null) return
    setPicked(i)
    if (autoRead) speakLine(false, revealOf(i))
  }

  const advance = () => {
    // A stop to predict waits for the child's choice.
    if (predict && picked === null) return
    if (index >= beats.length - 1) finish()
    else {
      setCompare(false)
      setPicked(null)
      setIndex(index + 1)
    }
  }

  // Sound effects and optional spoken line for each beat.
  useEffect(() => {
    if (!beat) return
    if (line?.sfx) sfx.play(line.sfx as SfxName)
    // Without automatic reading, a line the child asked for stops when the story moves on.
    if (!autoRead && talking) stopLine()
    // Runs once per beat: the sound belongs to that beat only.
  }, [index])

  /** The beat whose line was read automatically: each line is read once, when its beat opens or, for the first beat, as
      soon as the child has loaded (useActiveChild has no child on its first render, so autoRead starts false). */
  const autoReadBeat = useRef(-1)
  useEffect(() => {
    if (!beat || !autoRead || autoReadBeat.current === index) return
    autoReadBeat.current = index
    speakLine()
    // speakLine reads the current line; it changes only with the beat.
  }, [index, autoRead])

  // Leaving the story cuts the voice if it was the one speaking.
  useEffect(() => () => { if (reading.current > 0) speech.stop() }, [])

  // Keyboard: Enter, Space and → continue; Escape leaves (when the caller allows it). Keys pressed on a real
  // button (Salir, Saltar) keep their own meaning, and a held key does not race through the whole story.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof HTMLElement ? e.target : null
      const onControl = !!target?.closest('button, a, input, textarea, select')
      if ((e.key === 'Enter' || e.key === ' ') && onControl) return
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') {
        e.preventDefault()
        if (!e.repeat) advance()
      } else if (e.key === 'Escape' && onExit) {
        onExit()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const speakerName = (speaker: StoryLine['speaker'] | undefined): string | null => {
    if (!speaker || speaker === 'narrator') return null
    if (speaker === 'companion') return companion?.name?.trim() || ctx.petName
    return SPEAKER_NAMES[speaker] ?? null
  }

  const isChildLine = !!line && line.text.trim().startsWith('—')
  const speakerLabel = isChildLine ? ctx.childName : speakerName(line?.speaker)
  const text = line ? plainMixed(renderTemplate(line.text, ctx).replace(/^—\s*/, '')) : ''
  const diagram = scene?.diagram
  const math = !!predict && /^w[1-8]-mid$/.test(story.id)
  const drawn = math || (!!diagram && hasArt(diagram.art))
  const actorSize = drawn ? smallFigure(figure) : figure
  const rescue = sceneCount > 1 ? (beat?.scene ?? 0) / (sceneCount - 1) : 1

    const actors = scene?.cast.map((member, i) => {
      const isSpeaker = line?.speaker === member.id
      const pose: Pose = isSpeaker && line?.pose ? line.pose : isSpeaker ? 'talk' : member.pose
      const figureNode = member.id === 'companion' ? (
        <CompanionArt
          species={companion?.species ?? 'cat'}
          colorway={companion?.colorway}
          equipped={companion?.equipped}
          pose={pose}
          size={actorSize}
          flip={member.position === 'right'}
        />
      ) : member.id === 'narrator' ? null : (
        <Character id={member.id} pose={pose} size={actorSize} flip={member.position === 'right'} />
      )
      if (!figureNode) return null
      const wrapped = member.predicament && member.predicament !== 'none' && member.id === 'companion'
        ? <Predicament kind={member.predicament} rescue={rescue}>{figureNode}</Predicament>
        : figureNode
      const style: CSSProperties = { left: POSITION_LEFT[member.position], zIndex: isSpeaker ? 2 : 1 }
      return (
        <div key={`${member.id}-${i}`} className={clsx(s.actor, drawn && s.smallActor, isSpeaker && s.speaking)} style={style}>
          {wrapped}
        </div>
      )
    })

  return (
    <MotionConfig reducedMotion="user">
      <div className={s.root}>
        <AnimatePresence initial={false}>
          <motion.div
            key={beat?.scene ?? 0}
            className={s.background}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.6 }}
          >
            {!drawn && <WorldBackground id={diagram ? 'sky' : scene?.background ?? 'home'} vividness={1} />}
          </motion.div>
        </AnimatePresence>

        <header className={s.top}>
          {onExit ? (
            <BackButton variant="exit" onClick={onExit} />
          ) : <span />}
          <h1 className={s.title}>{renderTemplate(story.title, ctx)}</h1>
          <Button variant="ghost" size="sm" className={s.touch} onClick={skip}>Saltar</Button>
        </header>

        <div
          className={clsx(s.stage, drawn && s.drawnStage)}
          role="button"
          tabIndex={0}
          aria-label="Seguir la historia"
          onClick={advance}
        >
          {drawn && diagram && (
            // One drawing for the whole run of scenes: the zones that are new fade in (see the zone transition).
            <div className={s.artBox}>
              <ScienceArt
                topic={diagram.art}
                show={diagram.show}
                focus={diagram.focus}
                labels={diagram.labels ? Object.fromEntries(Object.entries(diagram.labels).map(([k, v]) => [k, renderTemplate(v, ctx)])) : undefined}
                maxWidth={760}
              />
              {actors}
            </div>
          )}

          {math && <MathScene id={story.id} revealed={picked !== null && !compare} />}
          {!drawn && actors}

          <AnimatePresence mode="wait" initial={false}>
            {line && (
              <motion.div
                key={index}
                className={clsx(s.bubble, drawn && s.drawnBubble, isChildLine && s.childBubble)}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                aria-live="polite"
              >
                {speakerLabel && <span className={s.speaker}>{speakerLabel}</span>}
                <p className={s.text}>{text}</p>
                {predict && picked === null && (
                  <div className={s.options} role="group" aria-label="Elige una respuesta">
                    {predict.options.map((option, i) => (
                      <button
                        key={i}
                        type="button"
                        className={s.option}
                        onClick={(e) => {
                          e.stopPropagation()
                          choose(i)
                        }}
                      >
                        {renderTemplate(option, ctx)}
                      </button>
                    ))}
                  </div>
                )}
                {math && revealText && <button className={s.compare} onClick={(event) => {
                  event.stopPropagation()
                  setCompare(!compare)
                }}>{compare ? 'Ver cómo queda' : 'Ver cómo estaba'}</button>}
                {revealText && <p className={clsx(s.text, s.reveal)} role="status">{plainMixed(revealText)}</p>}
                <button
                  type="button"
                  className={s.listen}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (talking) stopLine()
                    else speakLine(true, revealText ?? undefined)
                  }}
                >
                  {talking ? '⏹ Parar' : autoRead ? '🔊 Escuchar otra vez' : '🔊 Escuchar'}
                </button>
                {(!predict || picked !== null) && <span className={s.hint} aria-hidden="true">Toca para seguir ›</span>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <footer className={s.footer} aria-hidden="true">
          {beats.map((_, i) => (
            <span key={i} className={clsx(s.dot, i === index && s.dotOn, i < index && s.dotPast)} />
          ))}
        </footer>
      </div>
    </MotionConfig>
  )
}
