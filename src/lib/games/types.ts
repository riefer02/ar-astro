export type Direction = "up" | "down" | "left" | "right";

export interface Position {
  x: number;
  y: number;
}

export interface Bounds {
  width: number;
  height: number;
}

export interface GameObject {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  emoji: string;
  name: string;
}

export interface AttackEffect {
  id: number;
  x: number;
  y: number;
  direction: Direction;
  timestamp: number;
}

export interface FireProjectile {
  id: number;
  x: number;
  y: number;
  direction: Direction;
  createdAt: number;
  scale: number;
}

export interface DashState {
  active: boolean;
  startX: number;
  startY: number;
  direction: Direction;
  elapsed: number;
  trail: Position[];
}

export interface SpinState {
  active: boolean;
  elapsed: number;
  rotation: number;
}

export interface RoarState {
  active: boolean;
  elapsed: number;
  ringRadius: number;
  shakeOffset: Position;
}

export type EnemyType = "slime" | "bat" | "skeleton";
type EnemyState = "patrol" | "chase" | "dead";

export interface Enemy {
  id: string;
  type: EnemyType;
  x: number;
  y: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  state: EnemyState;
  speed: number;
  emoji: string;
  spawnX: number;
  spawnY: number;
  patrolTarget: Position;
  hitFlashUntil: number;
  deathStartedAt: number | null;
}

export type ObjectState = "default" | "activated" | "consumed";
export type AttackType = "sword" | "fire" | "dash" | "spin" | "roar";

export interface ReactiveObject extends GameObject {
  dialogue: string;
  objectState: ObjectState;
  reactsTo: AttackType[];
  activatedEmoji: string;
  activatedDialogue: string;
  lootCount: number;
  healAmount?: number;
}

export interface Collectible {
  id: number;
  x: number;
  y: number;
  createdAt: number;
}

export interface HitEffect {
  id: number;
  x: number;
  y: number;
  emoji: string;
  createdAt: number;
}
