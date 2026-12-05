/* Cross-agent component contracts inside src/world (integrator-owned).
   world-core agent: picker/, onboarding/, home/, map/, node/, story/, host/
   world-meta agent: guardian/, rewards/, album/, shop/, chest/, diploma/, free/, review/ */
import type { GuardianDef, StoryDef, SubjectId, WorldDef } from '@/types'

/** world-meta → src/world/guardian/GuardianChallenge.tsx (default export). Rendered by NodeScreen (world-core). */
export interface GuardianChallengeProps {
  guardian: GuardianDef
  world: WorldDef
  /** Passed: crystal + letter earned. NodeScreen persists progress and plays the rescue story. */
  onPass: (r: { correct: number; total: number; letter: string }) => void
  onFail: (r: { correct: number; total: number }) => void
  onExit: () => void
}

/** world-meta → src/world/rewards/RewardOverlay.tsx (default export). Shown after any node completes. */
export interface RewardOverlayProps {
  kind: 'node' | 'crystal' | 'season'
  /** Stars of this attempt («Esta vez»). */
  stars: number
  /** The best stars kept for the node («Tu mejor»), when it is known. */
  bestStars?: number
  /** True when this attempt raised the best stars of the node. */
  improved?: boolean
  /** Most stars this reward can show: 3 for a practice, 1 for a reading (story or lesson). Default 3. */
  maxStars?: number
  world: WorldDef
  letter?: string
  /** New stickers / accessories unlocked by this result. */
  newStickers?: string[]
  onContinue: () => void
}

/** world-core → src/world/story/StoryPlayer.tsx (default export). Also used by world-meta (rescue/finale scenes). */
export interface StoryPlayerProps {
  story: StoryDef
  onDone: () => void
  /** «Saltar»: when given, it is called instead of onDone (the story was not read). */
  onSkip?: () => void
  onExit?: () => void
}

/** world-meta → src/world/review/DailyReview.tsx (default export). Used as a node of kind 'review' and from home. */
export interface DailyReviewProps {
  onDone: (r: { correct: number; total: number; stars: number }) => void
  onExit?: () => void
}

/** world-core → src/world/host/GameHost.tsx exports <GameHostProvider worldId? nodeId?> which provides the real
    ActivityHost (attempt logging + mastery update + companion reactions) to everything below it. */
export interface GameHostProviderProps {
  worldId?: string
  nodeId?: string
  activity?: string
  /** The subject the play session is marked with (when missing: English on the Isla de Inglés, maths elsewhere). */
  subject?: SubjectId
  /** The teacher's mission this play comes from: its id goes into each attempt's context and the session summary. */
  assignmentId?: string
  /** The topic id of the exam this play belongs to (e.g. `cie-agua`): it goes into the session summary. */
  exam?: string
  children: React.ReactNode
}

/** world-core → src/world/host/CompanionBuddy.tsx: the companion + Lumi corner widget that reacts to host.react(). */
export interface CompanionBuddyProps {
  position?: 'bottom-left' | 'bottom-right'
  size?: number
}
