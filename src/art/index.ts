/* PUBLIC API of the art module (integrator-owned entry).
     art-characters → src/art/characters/index.ts : Character, CompanionArt, LumiHorn
     art-worlds     → src/art/worlds/index.ts     : Predicament, WorldBackground, Crystal, StarIcon, ChestArt, Sparkles, NodeIcon
   Prop contracts: src/types/art.ts and the stub signatures. */
export { Character, CompanionArt, LumiHorn } from './characters'
export { Predicament, WorldBackground, Crystal, StarIcon, ChestArt, Sparkles, NodeIcon } from './worlds'
export { WaterCycleArt, AtmosphereArt, WATER_LABEL_ZONES, ATM_LABEL_ZONES } from './science'
export type { WaterZone, AtmZone, ScienceArtProps } from './science'
