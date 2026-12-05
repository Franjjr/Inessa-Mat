# Ciencias (ciclo del agua y capas de la atmósfera) — plan de construcción

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Objetivo:** estrenar la asignatura Ciencias con dos temas (ciclo del agua, capas de la atmósfera), cada uno con
cuento ilustrado → juegos → «Cuéntaselo a {pet}» → examen de prueba → repaso espaciado, enganchado al motor (dominio,
estrellas, minutos, informe).

**Arquitectura:** Ciencias es la cuarta `LessonSubject` (`science`, destrezas `cie:`, temas `cie-`), como Lengua e
Inglés. Las preguntas no se generan: salen de un banco escrito a mano por tema; el generador elige una pregunta de la
destreza pedida en el escalón que toca por su caja de Leitner. Juegos y Repaso son la `DailySession` existente con un
planificador nuevo; el Examen es un recorrido sin pistas ni corrección, como la prueba inicial. El cuento es el
`StoryPlayer` con un dibujo de tema que se va encendiendo por escenas.

**Stack:** React + TypeScript + Vite, Vitest, Playwright, Supabase (SQL a mano).

**Spec:** `docs/superpowers/specs/2026-12-05-ciencias-atmosfera-agua-design.md` (léela entera antes de empezar).

## Restricciones globales

- Rama `ciencias` (ya creada sin seguir `origin/main`). Nada de push ni merge sin preguntar al dueño.
- Comprobación de tipos: `npx tsc -b` (nunca `tsc -p .`). Unitarias: `npx vitest run <ruta>`. e2e: `npx playwright test`.
- Todo texto para la niña en español, masculino genérico, plantillas `{child}`/`{pet}` y concordancias como en `src/content/README.md`. Nunca «sin publicidad».
- Nombres de capas: troposfera, estratosfera, mesosfera, termosfera, exosfera. Pasos del ciclo: evaporación, condensación, precipitación, recogida. Cada lista vive en **un solo** sitio por tema.
- Las actividades nunca dan la respuesta. Al fallar: el dibujo señala la zona, se dice el porqué (`why`) y la pregunta vuelve en la tanda.
- «No lo sé» siempre visible (errorType `dont-know`).
- Nunca reproducir audio en pruebas ni capturas.
- Botones alcanzables a 1000×490 y con toque (ver la memoria de alcance: no fiarse de `page.click`).
- Claves guardadas nuevas, nunca renombradas: banderas `cie:<tema>:cuento|juegos|contado|examen`, recompensas `sesion-ciencias:<día>`.
- Cada commit termina con `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Foco de revisión

1. **La niña cambia de dispositivo a mitad**: los pasos hechos (banderas OR) y la nota (sesión con `summary.exam`) deben verse en el otro. Prueba en Tarea 1 (resumen con `exam` pasa por `endSession`) y Tarea 10 (pasos leídos solo de banderas).
2. **Un niño de 2.º o 6.º con Ciencias activada**: se le ofrece y ve los dos temas. Prueba en Tarea 2 (`syllabusFor('science', g)` para g = 1..6 y sin curso).
3. **Respuesta escrita con mayúscula, sin tilde o con espacio**: «Evaporacion» es correcta; «evaporasion» es «¡Casi!». Prueba en Tarea 4.
4. **Sonido apagado**: cuento leído en pantalla, ningún juego depende de oír. Prueba en Tarea 7 (el cuento avanza sin voz) y en el banco (ningún tipo `sci-*` es de escucha).
5. **Ciencias sin migración 0007 en el servidor**: la app no rompe y los minutos de Ciencias no se suman a matemáticas en la app. Prueba en Tarea 1 (`activitySubjectOfSkill('cie:…') === 'science'`).

---

## Parte 1 · Base de la asignatura y ciclo del agua (usable sola)

### Tarea 1: Ciencias como asignatura

**Archivos:**
- Modificar: `src/types/child.ts` (`SUBJECTS`: `science.available = true`)
- Modificar: `src/engine/subjects.ts` (`LessonSubject`, `SUBJECT_OF_PREFIX`, `PLACEMENT_FLAGS`, `subjectOfSession`)
- Modificar: `src/types/org.ts` (`ActivitySubject` += `'science'`)
- Modificar: `src/types/progress.ts` (`SessionRecord.summary.exam?: string`)
- Modificar: `src/data/summary.ts` (subject de sesión y de destreza)
- Modificar: `src/world/session/logic.ts` (`REWARD_KEY.science = 'sesion-ciencias'`, `DONE_KEY.science = 'sesion-hecha-ciencias'`)
- Modificar: `src/world/host/GameHost.tsx` (prop `exam?: string` → `summary.exam`)
- Modificar: `src/world/home/todayEntry.ts` (`HOME_ORDER` += `'science'`, `FALLBACK_TITLE.science = 'Ciencias de hoy'`, `SESSION_TO.science = '/play/ciencias'`)
- Tests: `src/engine/__tests__/subjects.science.test.ts`, `src/world/session/logic.test.ts`

**Interfaces:**
- Produce: `LessonSubject = 'math' | 'language' | 'english' | 'science'`; `subjectOfSkill('cie:…') === 'science'`; `subjectOfSession({summary:{subject:'science'}}) === 'science'`; `sessionRewardKey(now,'science')`; `GameHostProviderProps.exam?: string`.
- `placementFlags('science')` = `{ done: 'placementCiencias', requested: 'placementCienciasRequested' }` (no hay prueba; solo completa el `Record`).

- [ ] **Paso 1: Pruebas que fallan** — `subjectOfSkill('cie:agua:orden')` → `'science'`; `masteryOf({ 'cie:agua:orden': m, 'eng:voc:saludos': m2 }, 'science')` solo contiene la de `cie:`; `subjectOfSession({ summary: {…, subject: 'science'} })` → `'science'`; `subjectOffered('science', 2)` y `(…, 6)` → `true`; `sessionRewardKey(new Date('2026-12-05T10:00:00Z'), 'science')` → `'sesion-ciencias:2026-12-05'`; `minutesOfSubject` cuenta una sesión `science`; el resumen de `data/summary` clasifica destreza `cie:` y sesión `science` como `'science'`.
- [ ] **Paso 2:** `npx vitest run src/engine/__tests__/subjects.science.test.ts src/world/session/logic.test.ts` → FALLA.
- [ ] **Paso 3:** Implementar los cambios de la lista; `npx tsc -b` señalará cada `Record<LessonSubject,…>` y `switch` que falte (SESSION_SETUP de `DailySession` incluido: entrada `science` con `activity: 'sesion-ciencias'`, `title: 'Mis juegos de Ciencias'`, `minutes: SCIENCE_GAMES_MINUTES` (Tarea 8; de momento `8`), `classFirst: false`, `adventure: false`, bloques `[['Juegos', '8 min · el tema de hoy'], ['Repaso', '2 min · lo que se te resiste']]`). Prueba de `GameHost`: con `exam="cie-agua"` el `endSession` recibe `summary.exam === 'cie-agua'` y `subject === 'science'`.
- [ ] **Paso 4:** pruebas en verde y `npx tsc -b` limpio.
- [ ] **Paso 5:** Commit «Ciencias: la cuarta asignatura (destrezas cie:, sesión y recompensa propias)».

### Tarea 2: Destrezas y temario de Ciencias

**Archivos:**
- Modificar: `src/engine/skills.ts` (`scienceSkill`, `parseSkill`, `SCIENCE_SKILLS`, tipo `ParsedSkill` con `{ type: 'ciencias'; topic: ScienceTopic; idea: string }`)
- Modificar: `src/engine/describe.ts` (`describeSkill`/`describeSkillShort` para `cie:`)
- Crear: `src/content/syllabus/ciencias.ts`
- Modificar: `src/content/syllabus/index.ts` (`subjectOfTopic` con `'cie-'`; `syllabusFor('science', cualquier curso)`)
- Tests: `src/content/syllabus/__tests__/ciencias.test.ts`, `src/engine/__tests__/skills.science.test.ts`

**Interfaces:**
- Produce: `type ScienceTopic = 'agua' | 'atm'`; `scienceSkill(topic: ScienceTopic, idea: string): SkillKey` → `cie:<topic>:<idea>`; `SCIENCE_SKILLS: SkillKey[]` (las 13 de la spec §6, en este orden: agua orden, evaporacion, condensacion, precipitacion, recogida, ideas; atm orden, troposfera, estratosfera, mesosfera, termosfera, exosfera, ideas); `CIENCIAS_SYLLABUS: Syllabus` (`id: 'ciencias-4'`, `course: 4`, un bloque `{ id: 'cie-tierra', name: 'La Tierra' }`, temas `cie-agua` «El ciclo del agua» y `cie-atm` «Las capas de la atmósfera», ambos `ordered: undefined`; `cie-atm` con `status: 'pendiente'` y `pendingNote` hasta la Tarea 11; una etapa por tema, `term: 1`, agua primero).

- [ ] **Paso 1: Pruebas que fallan** — `parseSkill('cie:agua:evaporacion')` → `{ type: 'ciencias', topic: 'agua', idea: 'evaporacion' }`; `parseSkill('cie:sol:x')` → `null`; `SCIENCE_SKILLS.length === 13` y todas parsean; `syllabusFor('science', g).id === 'ciencias-4'` para g ∈ {undefined,1,…,6}; `subjectOfTopic('cie-agua') === 'science'`; `teachingOrder(CIENCIAS_SYLLABUS)[0].id === 'cie-agua'`; `describeSkillShort('cie:atm:mesosfera')` → `'Mesosfera'`, `describeSkill('cie:agua:orden')` → `'El orden de los pasos del ciclo del agua'`.
- [ ] **Paso 2:** correr → FALLA.
- [ ] **Paso 3:** implementar. El texto de cada destreza (nombre corto y largo) no sale del contenido (el motor no importa `src/content`): ponlo en `src/engine/ciencias/skills.ts` como tabla `SCIENCE_SKILL_TEXT: Record<SkillKey, { short: string; long: string }>`.
- [ ] **Paso 4:** verde + `npx tsc -b`.
- [ ] **Paso 5:** Commit.

### Tarea 3: Los dibujos de tema

**Archivos:**
- Crear: `src/art/science/WaterCycleArt.tsx`, `src/art/science/AtmosphereArt.tsx` (este como esqueleto que renderiza `null` hasta la Tarea 11), `src/art/science/zones.ts`, `src/art/science/science.module.css`
- Modificar: `src/art/index.ts` (exportar), galería de arte (entrada para verlos)
- Test: `src/art/science/science.test.tsx`

**Interfaces:**
- Produce:
  ```ts
  export type WaterZone = 'sol' | 'mar' | 'evaporacion' | 'condensacion' | 'precipitacion' | 'recogida' | 'montana' | 'rio' | 'subterranea'
  export type AtmZone = 'troposfera' | 'estratosfera' | 'mesosfera' | 'termosfera' | 'exosfera' | 'tierra'
  export interface ScienceArtProps<Z extends string> {
    show?: Z[] | 'all'          // zonas encendidas (las demás, tenues); por defecto 'all'
    focus?: Z | null            // zona señalada (anillo pulsante) — al fallar
    labels?: Partial<Record<Z, string>>  // texto dentro de la etiqueta de la zona; sin entrada = sin etiqueta
    slot?: (zone: Z) => React.ReactNode  // contenido interactivo en la etiqueta (huecos de sci-label)
    title: string               // <title> accesible
  }
  export const WATER_LABEL_ZONES: WaterZone[]  // ['evaporacion','condensacion','precipitacion','recogida']
  export const ATM_LABEL_ZONES: AtmZone[]      // las 5 capas, de abajo arriba
  ```
- El dibujo: SVG en `viewBox="0 0 1000 620"`, estilo C (tokens de color de `src/styles`), sin texto incrustado (los nombres son `labels`). Agua: mar a la izquierda, Sol arriba, nube, lluvia sobre montaña, río bajando al mar, línea de agua subterránea, cuatro flechas curvas numeradas 1–4 con sus anclas de etiqueta. Cada zona en un `<g data-zone="…">`.

- [ ] **Paso 1: Pruebas que fallan** — con `show={['sol','mar']}` solo esos `g[data-zone]` tienen `data-on="true"`; `focus="condensacion"` marca `data-focus`; `labels={{ evaporacion: 'Evaporación' }}` muestra ese texto y ninguna otra etiqueta; `slot` se renderiza en las 4 anclas de `WATER_LABEL_ZONES`; el SVG tiene `role="img"` y `<title>`.
- [ ] **Paso 2:** FALLA. **Paso 3:** dibujar. **Paso 4:** verde; mirar la galería a 1180×820 y 1000×490: etiquetas sin pisarse (las capturas sin sonido). **Paso 5:** Commit.

### Tarea 4: Ejercicios `sci-*` en el motor

**Archivos:**
- Modificar: `src/types/exercise.ts` (5 `ExerciseKind`, sus interfaces, `ScienceExercise`, 3 `ErrorType`)
- Crear: `src/engine/ciencias/bank.ts` (tipos del banco), `src/engine/ciencias/exercises.ts`, `src/engine/ciencias/text.ts`
- Modificar: `src/engine/generate.ts`, `check.ts`, `hints.ts`, `statement.ts`, `daily.ts` (segundos estimados), `mastery.ts` (`CHOICE_KINDS` += `sci-choice`), `describe.ts` (`describeError`)
- Tests: `src/engine/ciencias/__tests__/exercises.test.ts`

**Interfaces:**
- Tipos (en `src/types/exercise.ts`):
  ```ts
  type Rung = 1 | 2 | 3
  interface SciBase { id: string; skill: SkillKey; topic: ScienceTopic; rung: Rung; why: string; focus?: string /* zona */ }
  SciLabelExercise    { kind: 'sci-label';    zones: string[]; bank: string[] | null; answer: string[] }        // bank null = escribir
  SciOrderExercise    { kind: 'sci-order';    prompt: string; cards: string[]; answer: number[] }               // answer = índices de cards en orden
  SciMatchExercise    { kind: 'sci-match';    left: string[]; right: string[]; answer: number[] }               // answer[i] = índice de right para left[i]
  SciChoiceExercise   { kind: 'sci-choice';   question: string; options: string[]; answer: number }             // V/F = options ['Verdadero','Falso']
  SciCompleteExercise { kind: 'sci-complete'; sentence: string /* con ___ */; options: string[] | null; answer: string; alts: string[] }
  ErrorType += 'sci-confusion' | 'sci-order' | 'sci-spelling'
  ```
- Respuestas (sin tipos nuevos de `Answer`): label → `{ type: 'facts', facts: string[] }` (un término por zona, en el orden de `zones`; `''` = hueco vacío); order y match → `{ type: 'numbers', values }`; choice → `{ type: 'choice', index }`; complete → `{ type: 'text', value }` si se escribe, `{ type: 'choice', index }` si hay `options`.
- Banco (`src/engine/ciencias/bank.ts`): `ScienceQuestion = Omit<SciLabelExercise|…, 'id'> & { qid: string }` (cada entrada ya es un ejercicio sin `id`); `ScienceBank = Record<SkillKey, ScienceQuestion[]>`; `registerScienceBank(topic, bank)` y `scienceBank(): ScienceBank` (el contenido de las Tareas 6 y 11 se registra en `src/content/ciencias/index.ts`; el motor no importa contenido).
- Funciones (`src/engine/ciencias/exercises.ts`):
  - `SCIENCE_KINDS: ExerciseKind[]`
  - `rungFor(box: number | null | undefined): Rung` — `null/<1` → 1, `1` → 2, `≥2` → 3.
  - `buildScience(kind: ExerciseKind | null, skill: SkillKey, rng: Rng, opts?: { rung?: Rung; avoid?: string[] }): ScienceExercise` — elige al azar una pregunta de la destreza con ese escalón (si no hay, el más cercano por debajo, luego por arriba), del `kind` pedido si se da, evitando `qid` de `avoid`; baraja `cards`, `right` y `options` y reajusta `answer`; `id = `${skill}#${qid}``.
  - `checkScience(ex, answer): CheckResult` — normaliza texto con `normalizeScienceText` (minúsculas, sin tildes, sin espacios extremos ni artículos «la/el» iniciales); exacto o alts → correcto; a distancia 1 de la respuesta → incorrecto con `errorType: 'sci-spelling'` y `feedback: '¡Casi! Se escribe «…»'`; elegir o escribir otro término del tema → `'sci-confusion'` con `given` = el término dado y `expected` = el correcto; orden equivocado → `'sci-order'`. `given`/`expected` legibles (p. ej. `'evaporación → condensación → …'`).
  - `hintsScience(ex): Hint[]` — tres niveles que nunca dicen la respuesta: 1) la pista del cuento (de `why` sin el término: el banco aporta `hint` opcional; si falta, «Acuérdate del cuento de Gotita»), 2) la mnemotecnia/estribillo del tema, 3) señalar la zona (`params.focus`).
  - `statementScience(ex): string`.

- [ ] **Paso 1: Pruebas que fallan** (con un banco de prueba registrado en el test): `rungFor(undefined)===1`, `rungFor(1)===2`, `rungFor(4)===3`; `buildScience(null,'cie:agua:evaporacion',rng,{rung:2})` devuelve una pregunta de escalón 2 de esa destreza, con `answer` coherente tras barajar (comprobar con `checkScience(ex, respuestaCorrecta).correct`); con `avoid` de todos menos uno, devuelve ese; `checkScience` de un `sci-complete` escrito: «Evaporacion» → correcto, «evaporasion» → `sci-spelling`, «condensación» → `sci-confusion` con `given:'condensación'`, `expected:'evaporación'`; `sci-order` mal → `sci-order`; ningún `hintsScience` contiene el texto de la respuesta (normalizado); `generate({ skills: ['cie:agua:orden'], count: 3 }, …)` devuelve 3 ejercicios `sci-*` distintos; `describeError('sci-confusion')` en español.
- [ ] **Paso 2:** FALLA. **Paso 3:** implementar y registrar en `generate/check/hints/statement` (mismo patrón que `ENGLISH_KINDS`/`buildEnglish`); segundos en `daily.ts`: label 45, order 35, match 45, choice 15, complete 20. **Paso 4:** verde + `npx tsc -b`. **Paso 5:** Commit.

### Tarea 5: Vistas de los ejercicios `sci-*`

**Archivos:**
- Crear: `src/activities/views/ciencias/{LabelView,OrderView,MatchView,ChoiceView,CompleteView}.tsx`, `Ciencias.module.css`, `ScienceArt.tsx` (elige `WaterCycleArt` o `AtmosphereArt` por `topic`), `ciencias.gallery.tsx`
- Modificar: `src/activities/registry.ts` (5 entradas `lazy`)
- Test: `src/activities/views/ciencias/__tests__/views.test.tsx`

**Interfaces:**
- Consume: Tarea 3 (`slot`, `focus`), Tarea 4 (tipos, `useAnswerFlow` existente de `../../groups/flow`, `AnswerBar`).
- Comportamiento común: al fallar (`flow.result.correct === false`) se pinta `ex.why` bajo el ejercicio y, si hay `focus`, el dibujo lo señala; nunca se muestra la respuesta antes de contestar. Reutiliza el estilo de `views/ingles/MatchView` y `CompleteView` donde encaje.
- `LabelView`: el dibujo con un hueco por zona de `ex.zones`; con `bank`, tocar una palabra y luego un hueco (o arrastrar); sin `bank`, cada hueco es un campo de texto con el teclado de letras existente.
- `OrderView`: tarjetas que se tocan en orden (se numeran al tocarlas; tocar de nuevo deshace la última). Con `topic` muestra el dibujo apagado encima como apoyo.
- `MatchView`: dos columnas, tocar izquierda y derecha une con línea/color.

- [ ] **Paso 1: Pruebas que fallan** (Testing Library, sin audio): cada vista envía la `Answer` del tipo indicado en la Tarea 4 al pulsar «Comprobar»; `LabelView` sin `bank` acepta texto y con `bank` no deja usar una palabra dos veces; tras un fallo aparece `why`; antes de contestar el DOM no contiene ningún texto de `answer` fuera de las opciones barajadas (en `sci-complete` escrito: no aparece la palabra); «No lo sé» presente.
- [ ] **Paso 2:** FALLA. **Paso 3:** implementar. **Paso 4:** verde; galería a 1000×490 en táctil: «Comprobar» y «No lo sé» alcanzables sin desplazar a ciegas. **Paso 5:** Commit.

### Tarea 6: El cuento con dibujo y paradas de predicción

**Archivos:**
- Modificar: `src/types/content.ts` (`StoryScene.diagram?`, `StoryLine.predict?`)
- Modificar: `src/world/story/StoryPlayer.tsx` (+ css)
- Test: `src/world/story/StoryPlayer.science.test.tsx`

**Interfaces:**
- Produce:
  ```ts
  StoryScene.diagram?: { art: 'agua' | 'atm'; show: string[] | 'all'; focus?: string; labels?: Record<string, string> }
  StoryLine.predict?: { options: string[]; answer: number; reveal: string }  // la pregunta es el text de la línea
  ```
- Con `diagram`, el dibujo ocupa el escenario en lugar de `WorldBackground` y los personajes van más pequeños abajo; las zonas nuevas respecto a la escena anterior se encienden con una animación breve (respetando `prefers-reduced-motion`).
- Una línea con `predict` muestra las opciones; tocar cualquiera dice `reveal` (con «¡Eso es!» si acierta, «¡Casi! Mira…» si no) y sigue. No se registra intento.

- [ ] **Paso 1: Pruebas que fallan** — escena con `diagram` no pinta `WorldBackground` y sí el dibujo con las zonas de `show`; en una línea `predict` el toque en el escenario **no** avanza hasta elegir; elegir muestra `reveal` y luego avanza; con `speech` no disponible el cuento se completa tocando (`onDone` llamado); no se llama a `host.report`.
- [ ] **Paso 2:** FALLA. **Paso 3:** implementar. **Paso 4:** verde. **Paso 5:** Commit.

### Tarea 7: Contenido del ciclo del agua

**Archivos:**
- Crear: `src/content/ciencias/agua.ts`, `src/content/ciencias/index.ts`, `src/content/ciencias/model.ts`
- Test: `src/content/ciencias/__tests__/agua.test.ts`, `src/content/ciencias/__tests__/bank.structure.test.ts` (genérico para todos los temas)

**Interfaces:**
- Produce (`model.ts`):
  ```ts
  interface ScienceTopicDef {
    id: 'cie-agua' | 'cie-atm'; topic: ScienceTopic; title: string; art: 'agua' | 'atm'
    terms: { id: string; name: string; zone: string; idea: string }[]   // la lista única de nombres (pasos o capas), en orden
    mnemonic: string                                                       // «Sube, se junta, cae y vuelve»
    story: StoryDef                                                        // id `cie-agua-cuento`
    explain: StoryDef                                                      // «Cuéntaselo»: la explicación modelo (escena muda + líneas)
    bank: ScienceBank
  }
  export const SCIENCE_TOPICS: ScienceTopicDef[]; export function scienceTopic(id: string): ScienceTopicDef | undefined
  ```
  `index.ts` llama a `registerScienceBank` al importarse y lo exporta desde `@/content`.
- Cuento «El viaje de Gotita»: las 5 escenas de la spec §4.1, 80–150 palabras cada una, con Lumi y `{pet}`, estribillo en cada escena, dos líneas `predict` (antes de la nube: «¿Qué crees que le pasa a Gotita cuando llega arriba, donde hace frío?»; antes de la lluvia). Cada escena enciende su zona (`diagram.show` acumulativo) y al final `labels` con los 4 nombres. Ciencia correcta: el vapor no se ve; las nubes son gotitas; el agua no se gasta.
- Banco: ≥ 40 preguntas, cada una de las 6 destrezas `cie:agua:*` con preguntas en los escalones 1, 2 y 3; errores típicos de la spec §3 como distractores; cada una con `why` (una o dos frases, para una niña de 8 años) y `focus` cuando la pregunta es de un paso.

- [ ] **Paso 1: Pruebas de estructura que fallan** (válidas para cualquier tema de `SCIENCE_TOPICS`): cada destreza de `SCIENCE_SKILLS` del tema tiene ≥ 1 pregunta en cada escalón; total ≥ 40; ninguna opción repetida en una pregunta; `answer` dentro de rango; toda pregunta tiene `why` no vacío; todo `focus` es una zona del dibujo; los términos que aparecen en `answer` de label/complete son nombres de `terms`; `qid` únicos; los cuentos pasan la validación existente de cuentos (plantillas, hablantes) y cada escena tiene `diagram`; ningún texto contiene «sin publicidad» ni «las nubes son vapor».
- [ ] **Paso 2:** FALLA. **Paso 3:** escribir el contenido. **Paso 4:** verde. **Paso 5:** Commit.

### Tarea 8: Planificador de Juegos y Repaso

**Archivos:**
- Crear: `src/engine/ciencias/daily.ts`
- Modificar: `src/engine/index.ts` (exportar), `src/world/session/DailySession.tsx` (rama `science`), `src/world/session/DailySessionScreen.tsx`, `src/app/routes.tsx`
- Test: `src/engine/ciencias/__tests__/daily.test.ts`

**Interfaces:**
- Produce:
  ```ts
  export const SCIENCE_GAMES_MINUTES = 8
  export const SCIENCE_REVIEW_MINUTES = 5
  export type ScienceRunMode = 'juegos' | 'repaso'
  export function planScienceSession(input: { child: ChildProfile; mastery: MasteryMap; attempts: readonly AttemptRecord[]; now: Date;
    mode: ScienceRunMode; topicId?: string; rng?: Rng }): DailyPlan
  export function scienceDueSkills(mastery: MasteryMap, now: Date): SkillKey[]  // destrezas cie: vencidas por Leitner, más urgentes primero
  ```
- Juegos (`topicId` obligatorio): bloque `new` con las destrezas del tema, cada una en `rungFor(box)`, empezando por la de `orden` si su caja < 2; las falladas recientes primero; ~`SCIENCE_GAMES_MINUTES` de práctica (10–14 ítems); variedad: nunca dos `kind` iguales seguidos; ninguna `qid` repetida en la tanda. Bloque `mix` final con 2 ítems de destrezas `cie:` vencidas de otros temas si las hay.
- Repaso: solo bloque `warmup` con `scienceDueSkills` (máximo 8 ítems, ~5 min), mezclando temas; vacío si no vence nada.
- `DailySession` acepta `scienceMode?: ScienceRunMode` y `topicId?: string`; rutas `/play/ciencias/:topicId/juegos` y `/play/ciencias/repaso`. Al terminar Juegos se pone la bandera `cie:<topic>:juegos`. La pregunta fallada vuelve 2–4 ítems después (ya lo hace `afterAnswer`).

- [ ] **Paso 1: Pruebas que fallan** — Juegos de `cie-agua` con dominio vacío: todos los ítems son `cie:agua:*`, escalón 1, ≥ 10 ítems, sin `kind` repetido seguido, sin `qid` repetido; con `cie:agua:evaporacion` en caja 3, sus ítems son escalón 3; Repaso sin nada vencido → plan vacío; con dos destrezas vencidas de temas distintos, aparecen ambas; `planScienceSession` no devuelve destrezas de otras asignaturas. Prueba de `DailySession` (patrón de `DailySession.test.tsx`): con `subject="science"` y `scienceMode="juegos"` se usa el planificador de Ciencias y al terminar `updateProgress` recibe la bandera `cie:agua:juegos`.
- [ ] **Paso 2:** FALLA. **Paso 3:** implementar. **Paso 4:** verde + `npx tsc -b`. **Paso 5:** Commit.

### Tarea 9: Examen de prueba

**Archivos:**
- Crear: `src/engine/ciencias/exam.ts`, `src/world/ciencias/ScienceExamScreen.tsx` (+ css)
- Modificar: `src/app/routes.tsx` (`/play/ciencias/:topicId/examen`)
- Tests: `src/engine/ciencias/__tests__/exam.test.ts`, `src/world/ciencias/__tests__/ScienceExamScreen.test.tsx`

**Interfaces:**
- Produce: `buildScienceExam(topicId: string, rng: Rng): ScienceExercise[]` — 10 preguntas: al menos una de cada destreza del tema, al menos un `sci-label` escrito (escalón 3) y un `sci-order`, el resto escalón 2–3, `kind` variados; `examMark(results: { correct: boolean }[]): number` → nota sobre 10 con un decimal (`7.5`); `examToReview(exs, results): SkillKey[]` (destrezas falladas, sin repetir, en orden de destreza).
- Pantalla: `GameHostProvider activity="examen-ciencias" subject="science" exam={topicId}`; `ExerciseView` con `showFeedback={false}` y `allowHints={false}` (como `PlacementScreen`); «No lo sé» visible; al final: nota grande, estrellas (1 con ≥ 5, 2 con ≥ 7, 3 con ≥ 9; una vez al día por tema con la clave `sesion-ciencias-examen:<tema>:<día>`), lista «Para repasar» con `describeSkill` de cada destreza fallada y botón «Repasarlo» (a Juegos). Pone la bandera `cie:<tema>:examen`.

- [ ] **Paso 1: Pruebas que fallan** — `buildScienceExam('cie-agua', rng)` tiene 10, cubre las 6 destrezas, incluye `sci-label` con `bank === null` y un `sci-order`, sin `qid` repetido; `examMark` de 7 de 10 → `7`, de 3 de 4 … sobre 10 → `7.5`; pantalla: no aparece `why` ni «¡Bien!» durante el examen; al final, nota y «Para repasar» con lo fallado; la sesión se cierra con `summary.exam === 'cie-agua'`.
- [ ] **Paso 2:** FALLA. **Paso 3:** implementar. **Paso 4:** verde. **Paso 5:** Commit.

### Tarea 10: Pantallas de la niña y entrada desde la casa

**Archivos:**
- Crear: `src/world/ciencias/ScienceShelfScreen.tsx` (`/play/ciencias`), `ScienceTopicScreen.tsx` (`/play/ciencias/:topicId`), `ScienceStoryScreen.tsx` (`/play/ciencias/:topicId/cuento`), `ScienceExplainScreen.tsx` (`/play/ciencias/:topicId/cuentalo`), `logic.ts`, css
- Modificar: `src/app/routes.tsx`, `src/world/home/ChildHomeScreen.tsx`, `src/world/home/todayEntry.ts`, `src/adult/child/SubjectsCard.tsx` (si filtra por `available`, ya sale)
- Tests: `src/world/ciencias/__tests__/logic.test.ts`, `ScienceTopicScreen.test.tsx`, `src/world/home/todayEntry.test.ts`, e2e `tests/e2e/ciencias.spec.ts`

**Interfaces:**
- Produce (`logic.ts`):
  ```ts
  type ScienceStep = 'cuento' | 'juegos' | 'contado' | 'examen'
  export const SCIENCE_STEPS: ScienceStep[]
  export const stepFlag = (topic: ScienceTopic, step: ScienceStep) => `cie:${topic}:${step}`
  export function stepsState(progress: ProgressState, topic: ScienceTopic): Record<ScienceStep, 'hecho' | 'abierto' | 'cerrado'>
  //   cuento siempre abierto; juegos y contado abiertos tras cuento; examen abierto tras juegos
  export function nextScienceStep(progress: ProgressState, mastery: MasteryMap, now: Date): { to: string; title: string }
  //   tema en curso = el primero de teachingOrder(CIENCIAS_SYLLABUS) disponible con algún paso sin hacer; su primer paso abierto
  //   sin hacer. Si todo está hecho: Repaso si vence algo, si no la estantería.
  ```
- Estantería: una tarjeta por tema disponible (título, dibujo pequeño, pasos hechos); los temas `pendiente` no salen.
- Tema: los cuatro pasos en fila, grandes, en orden, con estado; repetibles.
- Cuento: `StoryPlayer` con `story` del tema; `onDone` pone `cie:<tema>:cuento`. «Cuéntalo»: el dibujo mudo, el texto «Cuéntale a {pet} el viaje de Gotita con tus palabras», botón «Ya se lo he contado» → reproduce `explain` → bandera `cie:<tema>:contado`. Sin grabar ni puntuar.
- Casa: con `science` activada, la vista Ciencias del selector; «Hoy» = `nextScienceStep`; azulejos «Mis temas» (estantería) y «Repasar» (solo si `scienceDueSkills` no está vacío). `todayEntry` para `science` usa `nextScienceStep`.

- [ ] **Paso 1: Pruebas que fallan** — `stepsState` con banderas vacías → `{cuento:'abierto', juegos:'cerrado', contado:'cerrado', examen:'cerrado'}`; con `cuento` → juegos y contado abiertos; con `juegos` → examen abierto; `nextScienceStep` con nada hecho → `/play/ciencias/cie-agua/cuento`; con todo hecho y nada vencido → `/play/ciencias`; `todayEntry({subject:'science', …})` usa ese destino; `homeSubjects(['math','science'], 2)` incluye `science`. e2e (sin sonido; viewport 1000×490 táctil y 1280×800): el adulto activa Ciencias → la niña abre Ciencias → cuento entero tocando → Juegos con 2 respuestas → salir → los pasos se ven hechos tras recargar.
- [ ] **Paso 2:** FALLA. **Paso 3:** implementar. **Paso 4:** unitarias + `npx tsc -b` + `npx playwright test tests/e2e/ciencias.spec.ts`. **Paso 5:** Commit.

**Fin de la Parte 1:** `npx tsc -b`, `npx vitest run`, `npm run build`, `npx playwright test` en verde. Avisar al dueño de que el ciclo del agua ya se puede probar (preview local o rama), antes de seguir.

---

## Parte 2 · Capas de la atmósfera

### Tarea 11: Dibujo y contenido de la atmósfera

**Archivos:**
- Modificar: `src/art/science/AtmosphereArt.tsx` (dibujo real)
- Crear: `src/content/ciencias/atmosfera.ts`; modificar `src/content/ciencias/index.ts` y `src/content/syllabus/ciencias.ts` (`cie-atm` → `status: 'disponible'`, sin `pendingNote`)
- Tests: `src/content/ciencias/__tests__/atmosfera.test.ts` (la estructura ya la cubre `bank.structure.test.ts`), ampliar `science.test.tsx`

**Interfaces:** las de las Tareas 3 y 7, con `topic: 'atm'`, `art: 'atm'`.
- Dibujo: la Tierra curva abajo y 5 franjas apiladas (de abajo arriba) con su icono: nube/lluvia (+ Gotita pequeña), sombrilla de ozono y avión, estrella fugaz, aurora y estación espacial, satélite y estrellas del espacio. Grosores no proporcionales (legibles), con una nota en el código.
- Cuento «El ascensor del cielo»: 6 escenas (spec §4.2), ascensor con cinco botones; cada piso enciende su franja; paradas `predict` en el piso 3 («¿Hará frío o calor aquí arriba?») y en el 4; al bajar, «Tres Elefantes Miran Tus Estrellas» con la inicial de cada capa resaltada. Raíces: exo = fuera, termo = calor, meso = en medio.
- Ciencia correcta: la mesosfera es la más fría; la termosfera muy caliente; el ozono en la estratosfera; aviones grandes en la parte baja de la estratosfera; el tiempo (lluvia, nubes, viento) en la troposfera.
- Banco ≥ 40 en las 7 destrezas `cie:atm:*`, escalones 1–3; distractores: mesosfera ↔ estratosfera, termosfera «fría por estar alta», ozono en la troposfera.

- [ ] **Paso 1:** pruebas que fallan (estructura ya genérica; añadir: `cie-atm` disponible en `availableTopics`, `nextScienceStep` lleva a la atmósfera cuando el agua está toda hecha, `buildScienceExam('cie-atm')` cubre las 7). **Paso 2:** FALLA. **Paso 3:** dibujar y escribir. **Paso 4:** verde + galería a 1000×490. **Paso 5:** Commit.

---

## Parte 3 · Informe del adulto, servidor y voz

### Tarea 12: Tarjeta de Ciencias en el informe

**Archivos:**
- Crear: `src/engine/ciencias/report.ts`
- Modificar: `src/adult/child/LearningCards.tsx` (`ScienceCard`, `ID_PREFIX.science = 'ciencias-'`), `src/adult/child/ChildReportScreen.tsx`
- Tests: `src/engine/ciencias/__tests__/report.test.ts`, `src/adult/child/__tests__/ScienceCard.test.tsx`

**Interfaces:**
- Produce:
  ```ts
  export interface ScienceTopicReport {
    topicId: string; title: string
    steps: Record<ScienceStep, boolean>
    ideas: { skill: SkillKey; text: string; level: SkillLevel }[]
    confusions: { given: string; expected: string; times: number }[]   // de intentos 'sci-confusion' de 30 días, más frecuentes primero
    exams: { at: ISODate; mark: number }[]                              // sesiones con summary.exam, más reciente primero
  }
  export function scienceReport(input: { progress: ProgressState; mastery: MasteryMap; attempts: readonly AttemptRecord[];
    sessions: readonly SessionRecord[]; now: Date }): { topics: ScienceTopicReport[]; minutes: number }
  ```
- Tarjeta: por tema, los pasos hechos, cada idea con su nivel (mismos textos «Sin ver / Aprendiendo / Lo sabe / De memoria» que las otras tarjetas), «Confunde condensación con evaporación (3 veces)», última nota y las anteriores, minutos de la semana. Solo si Ciencias está activada.

- [ ] **Paso 1: Pruebas que fallan** — con dos intentos `sci-confusion` given «condensación» expected «evaporación» → una confusión `times: 2`; dos sesiones de examen de `cie-agua` (7/10 y 9/10) → `exams` ordenado con 9 primero si es la más reciente; `exam` de una sesión que no es de ciencias se ignora; tarjeta oculta sin `science` activada. **Paso 2:** FALLA. **Paso 3:** implementar. **Paso 4:** verde. **Paso 5:** Commit.

### Tarea 13: Migración 0007, voz y cierre

**Archivos:**
- Crear: `supabase/migrations/0007_ciencias.sql` (+ su prueba SQL junto a las existentes)
- Modificar: `src/audio/pronunciation.ts` si hace falta
- Modificar: `docs/` (nota breve en `src/content/README.md` sobre `src/content/ciencias`)

**Interfaces:**
- La 0007 reemplaza (`create or replace`) cada función de la 0006 que clasifica por prefijo (`lng:%`, `eng:%`, `calig:%`): añadir `cie:%` → `'science'` en todas, y sacar las sesiones `summary->>'subject' = 'science'` de los conteos de matemáticas. Mismo estilo y comentarios que la 0006; idempotente.
- Voz: comprobar con la función de pronunciación existente (sin reproducir audio) que troposfera, estratosfera, mesosfera, termosfera, exosfera, evaporación, condensación, precipitación y «Gotita» no necesitan arreglo; si alguna sí, añadirla con su prueba.

- [ ] **Paso 1:** prueba SQL que falla: una fila de intento `cie:agua:orden` cuenta en `child_activity` como `science` y no en matemáticas. **Paso 2:** FALLA (si las pruebas SQL corren en local; si no, revisión cruzada línea a línea con la 0006). **Paso 3:** escribir la 0007. **Paso 4:** verde. **Paso 5:** Commit.
- [ ] **Paso 6: Cierre** — `npx tsc -b`, `npx vitest run`, `npm run build`, `npx playwright test` en verde (anotar fallos previos conocidos de `main`, p. ej. `p-lengua` por tiempo). Abrir PR contra `main` (preguntar antes al dueño), con el aviso: **aplicar la 0007 en el SQL Editor de Supabase antes de fusionar**.
