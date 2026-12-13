export type GameMode = 'classic' | 'puzzle' | 'race' | 'hell' | 'speedrun' | 'endless' | 'reverse' | 'betray' | 'zero_g';

export type DifficultyLevel = 'normal' | 'hard' | 'nightmare';

export type ScreenView = 'HOME' | 'PLAYING' | 'EDITOR';

export type QualityLevel = 'high' | 'medium' | 'low';

export type LevelCategory = 'main' | 'hell' | 'speedrun' | 'hidden' | 'easter';

export type PlatformKind =
  | 'solid'         // Standard black hand-drawn solid platform
  | 'fake_floor'    // Dashed line floor: collapses shortly after stepping on it (or pass-through)
  | 'moving'        // Moves along axis between range
  | 'breakable'     // Cracks & breaks when stepped on or hit
  | 'erasable_wall' // Can be erased by dragging the Eraser tool or clicking a linked word
  | 'secret_crack'  // Faintly glimmers when player is close; reveals hidden level portal
  | 'bounce'        // Sketch spring pad launching stickman upward
  | 'oneway';       // Jump up through from below

export interface PlatformDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  // Optional movement params
  moveAxis?: 'x' | 'y';
  moveRange?: number;
  moveSpeed?: number;
  // Optional bounce power
  bounceVy?: number;
  // Optional visibility / rule link
  initiallyHidden?: boolean;
  linkedTriggerId?: string;
  invertVisibilityOnTrigger?: boolean;
  // Visual hint label (only tiny sketch mark, never big spoiler text)
  label?: string;
}

export type HazardKind =
  | 'spike'         // Standard black ink spikes
  | 'fake_spike'    // Looks like spikes, actually harmless doodle!
  | 'pendulum'      // Swinging ink weight on string
  | 'gear'          // Rotating toothed sketch gear
  | 'falling_block';// Drops when player walks beneath or hits plate

export interface HazardDef {
  id: string;
  kind: HazardKind;
  x: number;
  y: number;
  w: number;
  h: number;
  // Pendulum params
  pivotX?: number;
  pivotY?: number;
  ropeLength?: number;
  swingAngle?: number;
  swingSpeed?: number;
  // Gear rotation
  spinSpeed?: number;
  // Triggered falling block / disabling via word puzzle
  linkedTriggerId?: string;
  disableOnTrigger?: boolean;
  turnSafeOnTrigger?: boolean;
  isTrickTrap?: boolean; // Counts toward "dodge 5 trick traps" hidden unlock
}

export type InteractiveWordAction =
  | 'toggle_trigger'   // Toggles a triggerId (opens wall, disables spikes, flips rule)
  | 'erase_word'       // Clicking specific character removes it (e.g. "不" in "此路不通")
  | 'flip_gravity'     // Reverses gravity
  | 'flip_controls'    // Toggles inverted left/right controls
  | 'unlock_door'      // Unlocks the exit door
  | 'stop_door'        // Stops a runaway door
  | 'unlock_hidden';   // Unlocks a hidden level trigger

export interface TextPlaqueDef {
  id: string;
  x: number;
  y: number;
  /** Full text before interaction */
  text: string;
  /** Text displayed after interaction */
  alteredText: string;
  /** Optional substring to highlight slightly on hover as clickable token */
  clickableToken?: string;
  action: InteractiveWordAction;
  triggerId?: string;
  hiddenLevelId?: string;
  /** Whether clicking directly on canvas triggers it, or pressing E nearby, or both */
  allowDirectClick?: boolean;
}

export type PropKind =
  | 'box'             // Pushable & slightly draggable sketch crate
  | 'eraser'          // Draggable eraser that erases erasable_wall / hazards / fake walls
  | 'key'             // Draggable or collectible key to unlock a locked door
  | 'bridge_plank'    // Draggable plank to bridge gaps
  | 'plate'           // Pressure plate activated by player or box
  | 'teleporter'      // Hidden or visible sketch portal line
  | 'secret_portal'   // Portal leading directly to a hidden or easter egg level
  | 'fan'             // Wind fan blowing upward or sideways
  | 'balloon'         // Draggable & rideable floating sketch balloon
  | 'trampoline_prop' // Draggable mini spring trampoline
  | 'checkpoint'      // Mid-level respawn flag
  | 'switch_button';  // Step-on or clickable toggle switch button

export interface PropDef {
  id: string;
  kind: PropKind;
  x: number;
  y: number;
  w: number;
  h: number;
  draggable?: boolean;
  targetX?: number; // For teleporter destination
  targetY?: number;
  linkedTriggerId?: string; // For pressure plates, switches, or triggered fans/portals
  targetLevelId?: string;   // For secret_portal -> hidden / easter egg level
  label?: string;
  invisibleUntilNear?: boolean;
  windDir?: 'up' | 'right' | 'left';
  windPower?: number;
  windRange?: number;
}

export interface CollectibleDef {
  id: string;
  kind: 'chalk' | 'star';
  x: number;
  y: number;
}

export interface DoorDef {
  x: number;
  y: number;
  w: number;
  h: number;
  locked?: boolean;
  isFake?: boolean; // Fake Tea-Egg door! Runs away or turns into spikes when approached
  runsAway?: boolean; // Runs away until stopped by word plaque or pause trick
  linkedUnlockTriggerId?: string;
  linkedStopTriggerId?: string;
}

export interface AIRacerConfig {
  id: string;
  name: string;
  color: string;
  speedMultiplier: number;
  jumpSkill: number;      // 0..1 likelihood to jump hazards cleanly
  takesShortcut: boolean; // Whether AI attempts upper shortcut lane
}

export interface LevelDef {
  id: string;
  code: string;        // e.g., "01", "H-01", "E-01"
  indexLabel: string;  // Displayed in mini HUD e.g. "1/5" or "隐·1"
  title: string;
  subtitle: string;
  category: LevelCategory;
  mode: GameMode;
  worldWidth: number;
  worldHeight: number;
  minX?: number;       // Allow walking left of 0 for easter eggs!
  spawn: { x: number; y: number };
  gravityDir?: 1 | -1;
  autoFlipGravitySec?: number; // Periodically flips gravity automatically
  invertControls?: boolean;
  parTimeSec: number;  // Benchmark time for 3-star rating
  timeLimitSec?: number; // Countdown limit for speedrun mode
  maxLives?: number;     // Life limit for hell mode (e.g. 3 hearts)
  isEndless?: boolean;   // Procedurally streaming endless tower/runner
  isDailyRandom?: boolean;
  unlockConditionDesc: string;
  hintText: string;    // Subtle non-spoilery tip available in pause/guide
  platforms: PlatformDef[];
  hazards: HazardDef[];
  plaques: TextPlaqueDef[];
  props: PropDef[];
  collectibles: CollectibleDef[];
  door: DoorDef;
  fakeDoors?: DoorDef[];
  aiRacers?: AIRacerConfig[];
  rewardSkinId?: string;
}

export interface SkinDef {
  id: string;
  name: string;
  description: string;
  strokeColor: string;
  secondaryColor: string;
  accessory: 'none' | 'scarf' | 'crown' | 'headband' | 'halo' | 'ninja' | 'wizard_hat' | 'cat_ears' | 'visor';
  isRainbow?: boolean;
  perk?: 'trail' | 'shield' | 'speed' | 'tripleJump' | 'magnet';
  perkLabel?: string;
  unlockHint: string;
  unlockedByDefault?: boolean;
}

export interface LevelRecord {
  completed: boolean;
  bestTimeSec: number | null;
  stars: number; // 0..3
  bestDeaths: number | null;
  bestRank?: number | null;
  collectedIds: string[];
}

export interface SaveData {
  version: number;
  totalChalks: number;
  totalStars: number;
  endlessBestDistance: number;
  dailyCompletedDate?: string;
  unlockedLevels: string[]; // Hidden/easter levels unlocked
  unlockedSkins: string[];
  equippedSkinId: string;
  equippedPerks: {
    trail: boolean;
    shield: boolean;
    speed: boolean;
    tripleJump: boolean;
    magnet: boolean;
  };
  unlockedPerks: {
    trail: boolean;
    shield: boolean;
    speed: boolean;
    tripleJump: boolean;
    magnet: boolean;
  };
  levelRecords: Record<string, LevelRecord>;
  customLevels: LevelDef[];
  settings: {
    quality: QualityLevel;
    difficulty: DifficultyLevel;
    muted: boolean;
    bgmVolume: number;
    sfxVolume: number;
    showTouchControls: 'auto' | 'on' | 'off';
  };
}

export interface LevelClearResult {
  levelId: string;
  timeSec: number;
  deaths: number;
  starsEarned: number;
  chalksCollected: number;
  starsCollectedInLevel: number;
  raceRank?: number;
  totalRacers?: number;
  failed?: boolean;
  failReason?: string;
  endlessDistance?: number;
  isNewBestDistance?: boolean;
  newlyUnlockedLevels: string[];
  newlyUnlockedSkins: string[];
  newlyUnlockedPerks: string[];
}
