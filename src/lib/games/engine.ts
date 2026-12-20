import type {
  AttackEffect,
  Bounds,
  Collectible,
  DashState,
  Direction,
  Enemy,
  FireProjectile,
  GameObject,
  HitEffect,
  ObjectState,
  Position,
  ReactiveObject,
  RoarState,
  SpinState,
} from "./types";
import {
  ATTACK_COOLDOWN,
  ATTACK_DURATION,
  ATTACK_OFFSETS,
  CONTACT_DAMAGE,
  DAMAGE_VALUES,
  DASH_COOLDOWN,
  DASH_DURATION,
  DASH_SPEED,
  DIRECTION_VECTORS,
  ENEMY_CHASE_RANGE,
  ENEMY_DEATH_DURATION,
  ENEMY_DEFINITIONS,
  ENEMY_PATROL_RANGE,
  ENEMY_SIZE,
  ENEMY_SPAWNS,
  FACING_DISTANCE,
  FIRE_COOLDOWN,
  FIRE_DURATION,
  FIRE_SPEED,
  GAME_HEIGHT,
  GAME_WIDTH,
  GEM_LIFETIME,
  GEM_PICKUP_RANGE,
  HIT_EFFECT_DURATION,
  HIT_FLASH_DURATION,
  INTERACTION_RANGE,
  INVINCIBILITY_DURATION,
  MAX_HP,
  PLAYER_SIZE,
  PLAYER_SPEED,
  REACTIVE_OBJECTS,
  ROAR_COOLDOWN,
  ROAR_DURATION,
  ROAR_KNOCKBACK,
  ROAR_MAX_RADIUS,
  SHAKE_INTENSITY,
  SPIN_COOLDOWN,
  SPIN_DURATION,
  SPIN_HIT_INTERVAL,
  SPIN_RADIUS,
  SPIN_ROTATIONS,
} from "./constants";

const BOUNDS: Bounds = { width: GAME_WIDTH, height: GAME_HEIGHT };
const INITIAL_POSITION: Position = { x: 400, y: 300 };

export interface GameInput {
  isDirectionActive(dir: Direction): boolean;
}

export type GameEvent = { type: "object-activated"; object: ReactiveObject };

export interface GameSnapshot {
  player: Position;
  direction: Direction;
  isMoving: boolean;
  isAttacking: boolean;
  isInvincible: boolean;
  facingObject: ReactiveObject | null;
  objects: ReactiveObject[];
  attackEffects: AttackEffect[];
  fireProjectiles: FireProjectile[];
  dashState: DashState;
  spinState: SpinState;
  roarState: RoarState;
  enemies: Enemy[];
  gems: Collectible[];
  hitEffects: HitEffect[];
  hp: number;
  score: number;
  isDead: boolean;
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value));

function aabb(
  x1: number,
  y1: number,
  w1: number,
  h1: number,
  x2: number,
  y2: number,
  w2: number,
  h2: number,
): boolean {
  return x1 < x2 + w2 && x1 + w1 > x2 && y1 < y2 + h2 && y1 + h1 > y2;
}

function collides(
  x: number,
  y: number,
  width: number,
  height: number,
  objects: GameObject[],
): boolean {
  if (
    x < 0 ||
    y < 0 ||
    x + width > BOUNDS.width ||
    y + height > BOUNDS.height
  ) {
    return true;
  }
  return objects.some((obj) =>
    aabb(x, y, width, height, obj.x, obj.y, obj.width, obj.height),
  );
}

function randomPatrolTarget(spawnX: number, spawnY: number): Position {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * ENEMY_PATROL_RANGE;
  return {
    x: clamp(spawnX + Math.cos(angle) * dist, 0, BOUNDS.width - ENEMY_SIZE),
    y: clamp(spawnY + Math.sin(angle) * dist, 0, BOUNDS.height - ENEMY_SIZE),
  };
}

function createEnemies(): Enemy[] {
  return ENEMY_SPAWNS.map((spawn, i) => {
    const def = ENEMY_DEFINITIONS[spawn.type];
    return {
      id: `enemy-${i}`,
      type: spawn.type,
      x: spawn.x,
      y: spawn.y,
      width: ENEMY_SIZE,
      height: ENEMY_SIZE,
      hp: def.hp,
      maxHp: def.hp,
      state: "patrol",
      speed: def.speed,
      emoji: def.emoji,
      spawnX: spawn.x,
      spawnY: spawn.y,
      patrolTarget: randomPatrolTarget(spawn.x, spawn.y),
      hitFlashUntil: 0,
      deathStartedAt: null,
    };
  });
}

const IDLE_DASH: DashState = {
  active: false,
  startX: 0,
  startY: 0,
  direction: "down",
  elapsed: 0,
  trail: [],
};
const IDLE_SPIN: SpinState = { active: false, elapsed: 0, rotation: 0 };
const IDLE_ROAR: RoarState = {
  active: false,
  elapsed: 0,
  ringRadius: 0,
  shakeOffset: { x: 0, y: 0 },
};

export class DragonEngine {
  private pos: Position;
  private dir: Direction = "down";

  constructor(position: Position = INITIAL_POSITION) {
    this.pos = { ...position };
  }
  private moving = false;

  private hp = MAX_HP;
  private invincibleUntil = 0;
  private score = 0;

  private enemies = createEnemies();
  private gems: Collectible[] = [];
  private nextGemId = 0;
  private hitEffects: HitEffect[] = [];
  private nextHitEffectId = 0;

  private objectStates = new Map<string, ObjectState>(
    REACTIVE_OBJECTS.map((obj) => [obj.id, obj.objectState]),
  );

  private attackEffects: AttackEffect[] = [];
  private lastAttackTime = 0;
  private attackingUntil = 0;

  private projectiles: FireProjectile[] = [];
  private lastFireTime = 0;
  private dash: DashState = { ...IDLE_DASH };
  private lastDashTime = 0;
  private spin: SpinState = { ...IDLE_SPIN };
  private lastSpinTime = 0;
  private roar: RoarState = { ...IDLE_ROAR };
  private lastRoarTime = 0;

  private hitPairs = new Set<string>();
  private spinHitTimes = new Map<string, number>();
  private prevDashActive = false;
  private prevRoarActive = false;

  // --- Queries ---

  isInvincible(now = Date.now()): boolean {
    return now < this.invincibleUntil;
  }

  isDead(): boolean {
    return this.hp <= 0;
  }

  getFacingObject(): ReactiveObject | null {
    const vec = DIRECTION_VECTORS[this.dir];
    const pos = {
      x: this.pos.x + vec.x * FACING_DISTANCE,
      y: this.pos.y + vec.y * FACING_DISTANCE,
    };
    let closest: ReactiveObject | null = null;
    let closestDist = INTERACTION_RANGE;
    for (const obj of this.objects()) {
      const dx = pos.x - (obj.x + obj.width / 2);
      const dy = pos.y - (obj.y + obj.height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < closestDist) {
        closest = obj;
        closestDist = dist;
      }
    }
    return closest;
  }

  getSnapshot(now = Date.now()): GameSnapshot {
    const objects = this.objects();
    return {
      player: { ...this.pos },
      direction: this.dir,
      isMoving: this.moving,
      isAttacking: now < this.attackingUntil,
      isInvincible: now < this.invincibleUntil,
      facingObject: this.getFacingObject(),
      objects,
      attackEffects: this.attackEffects.filter(
        (effect) => now - effect.timestamp <= ATTACK_DURATION + 100,
      ),
      fireProjectiles: this.projectiles,
      dashState: this.dash,
      spinState: this.spin,
      roarState: this.roar,
      enemies: this.enemies,
      gems: this.gems,
      hitEffects: this.hitEffects,
      hp: this.hp,
      score: this.score,
      isDead: this.hp <= 0,
    };
  }

  // --- Player actions ---

  performAttack(): void {
    const now = Date.now();
    if (now - this.lastAttackTime < ATTACK_COOLDOWN) return;
    this.lastAttackTime = now;
    this.attackingUntil = now + ATTACK_DURATION;
    const offset = ATTACK_OFFSETS[this.dir];
    this.attackEffects.push({
      id: now,
      x: this.pos.x + offset.x,
      y: this.pos.y + offset.y,
      direction: this.dir,
      timestamp: now,
    });
  }

  fireBreath(): void {
    const now = Date.now();
    if (now - this.lastFireTime < FIRE_COOLDOWN) return;
    this.lastFireTime = now;
    const vec = DIRECTION_VECTORS[this.dir];
    const half = PLAYER_SIZE / 2;
    this.projectiles.push({
      id: now,
      x: this.pos.x + half + vec.x * 20,
      y: this.pos.y + half + vec.y * 20,
      direction: this.dir,
      createdAt: now,
      scale: 1,
    });
  }

  wingDash(): void {
    const now = Date.now();
    if (now - this.lastDashTime < DASH_COOLDOWN || this.dash.active) return;
    this.lastDashTime = now;
    this.dash = {
      active: true,
      startX: this.pos.x,
      startY: this.pos.y,
      direction: this.dir,
      elapsed: 0,
      trail: [{ x: this.pos.x, y: this.pos.y }],
    };
  }

  spinAttack(): void {
    const now = Date.now();
    if (now - this.lastSpinTime < SPIN_COOLDOWN || this.spin.active) return;
    this.lastSpinTime = now;
    this.spin = { active: true, elapsed: 0, rotation: 0 };
  }

  dragonRoar(): void {
    const now = Date.now();
    if (now - this.lastRoarTime < ROAR_COOLDOWN || this.roar.active) return;
    this.lastRoarTime = now;
    this.roar = {
      active: true,
      elapsed: 0,
      ringRadius: 0,
      shakeOffset: { x: 0, y: 0 },
    };
  }

  heal(amount: number): void {
    this.hp = Math.min(MAX_HP, this.hp + amount);
  }

  activateObject(id: string): void {
    this.objectStates.set(id, "activated");
  }

  consumeObject(id: string): void {
    this.objectStates.set(id, "consumed");
  }

  // --- Simulation ---

  tick(deltaTime: number, input: GameInput): GameEvent[] {
    const now = Date.now();
    const dt = Math.min(deltaTime, 50);
    const events: GameEvent[] = [];

    // Drop expired transient effects before resolving hits this frame.
    this.attackEffects = this.attackEffects.filter(
      (effect) => now - effect.timestamp <= ATTACK_DURATION + 100,
    );
    this.hitEffects = this.hitEffects.filter(
      (effect) => now - effect.createdAt < HIT_EFFECT_DURATION,
    );

    if (!this.dash.active) this.updateMovement(dt, input);
    this.updatePowers(dt, now);
    const orbs = this.spin.active ? this.spinOrbs() : [];
    this.checkCombat(now, orbs);
    this.checkObjectHits(now, orbs, events);
    this.updateEnemies(dt, now);
    this.checkContactDamage(now);
    this.updateCollectibles(now);

    return events;
  }

  private updateMovement(dt: number, input: GameInput): void {
    const speed = PLAYER_SPEED * (dt / 16);
    let dx = 0;
    let dy = 0;
    let newDirection: Direction | null = null;

    if (input.isDirectionActive("up")) {
      dy = -speed;
      newDirection = "up";
    }
    if (input.isDirectionActive("down")) {
      dy = speed;
      newDirection = "down";
    }
    if (input.isDirectionActive("left")) {
      dx = -speed;
      newDirection = "left";
    }
    if (input.isDirectionActive("right")) {
      dx = speed;
      newDirection = "right";
    }

    if (dx === 0 && dy === 0) {
      this.moving = false;
      return;
    }

    const obstacles = this.objects();
    const { x, y } = this.pos;
    const candidate = !collides(
      x + dx,
      y + dy,
      PLAYER_SIZE,
      PLAYER_SIZE,
      obstacles,
    )
      ? { x: x + dx, y: y + dy }
      : !collides(x + dx, y, PLAYER_SIZE, PLAYER_SIZE, obstacles)
        ? { x: x + dx, y }
        : !collides(x, y + dy, PLAYER_SIZE, PLAYER_SIZE, obstacles)
          ? { x, y: y + dy }
          : null;

    if (candidate) {
      this.pos = candidate;
    }
    if (newDirection) this.dir = newDirection;
    this.moving = true;
  }

  private updatePowers(dt: number, now: number): void {
    // Fire projectiles
    if (this.projectiles.length > 0) {
      const remaining: FireProjectile[] = [];
      for (const p of this.projectiles) {
        const vec = DIRECTION_VECTORS[p.direction];
        const speed = FIRE_SPEED * (dt / 16);
        const age = now - p.createdAt;
        const x = p.x + vec.x * speed;
        const y = p.y + vec.y * speed;
        if (
          age > FIRE_DURATION ||
          x < -20 ||
          x > BOUNDS.width + 20 ||
          y < -20 ||
          y > BOUNDS.height + 20
        ) {
          continue;
        }
        remaining.push({
          ...p,
          x,
          y,
          scale: 1 + (age / FIRE_DURATION) * 0.4,
        });
      }
      this.projectiles = remaining;
    }

    // Wing dash
    if (this.dash.active) {
      const elapsed = this.dash.elapsed + dt;
      if (elapsed >= DASH_DURATION) {
        this.dash = { ...IDLE_DASH, trail: [] };
      } else {
        const vec = DIRECTION_VECTORS[this.dash.direction];
        const moveBy = DASH_SPEED * (dt / 16);
        const x = this.pos.x + vec.x * moveBy;
        const y = this.pos.y + vec.y * moveBy;
        if (collides(x, y, PLAYER_SIZE, PLAYER_SIZE, this.objects())) {
          this.dash = { ...IDLE_DASH, trail: [] };
        } else {
          this.pos = { x, y };
          this.dash = {
            ...this.dash,
            elapsed,
            trail: [...this.dash.trail, { x, y }].slice(-3),
          };
        }
      }
    }

    // Spin attack
    if (this.spin.active) {
      const elapsed = this.spin.elapsed + dt;
      if (elapsed >= SPIN_DURATION) {
        this.spin = { ...IDLE_SPIN };
      } else {
        const progress = elapsed / SPIN_DURATION;
        this.spin = {
          active: true,
          elapsed,
          rotation: progress * SPIN_ROTATIONS * 360,
        };
      }
    }

    // Dragon roar
    if (this.roar.active) {
      const elapsed = this.roar.elapsed + dt;
      if (elapsed >= ROAR_DURATION) {
        this.roar = { ...IDLE_ROAR, shakeOffset: { x: 0, y: 0 } };
      } else {
        const progress = elapsed / ROAR_DURATION;
        let shakeOffset: Position = { x: 0, y: 0 };
        if (elapsed < 400) {
          const decay = 1 - elapsed / 400;
          shakeOffset = {
            x: (Math.random() * 2 - 1) * SHAKE_INTENSITY * decay,
            y: (Math.random() * 2 - 1) * SHAKE_INTENSITY * decay,
          };
        }
        this.roar = {
          active: true,
          elapsed,
          ringRadius: progress * ROAR_MAX_RADIUS,
          shakeOffset,
        };
      }
    }
  }

  private spinOrbs(): Position[] {
    const pcx = this.pos.x + PLAYER_SIZE / 2;
    const pcy = this.pos.y + PLAYER_SIZE / 2;
    return [0, 1, 2, 3].map((i) => {
      const angle = (this.spin.rotation * Math.PI) / 180 + (i * Math.PI) / 2;
      return {
        x: pcx + Math.cos(angle) * SPIN_RADIUS - 10,
        y: pcy + Math.sin(angle) * SPIN_RADIUS - 10,
      };
    });
  }

  private applyDamage(
    enemyId: string,
    damage: number,
    now: number,
    kx = 0,
    ky = 0,
  ): void {
    const enemy = this.enemies.find((e) => e.id === enemyId);
    if (!enemy || enemy.state === "dead") return;

    const centerX = enemy.x + enemy.width / 2;
    const centerY = enemy.y + enemy.height / 2;
    this.hitEffects.push({
      id: this.nextHitEffectId++,
      x: centerX,
      y: enemy.y,
      emoji: damage >= 2 ? "\uD83D\uDCA5" : "\u2728",
      createdAt: now,
    });

    enemy.hp -= damage;
    enemy.x = clamp(enemy.x + kx, 0, BOUNDS.width - enemy.width);
    enemy.y = clamp(enemy.y + ky, 0, BOUNDS.height - enemy.height);

    if (enemy.hp <= 0) {
      enemy.hp = 0;
      enemy.state = "dead";
      enemy.deathStartedAt = now;
      enemy.hitFlashUntil = 0;
      this.spawnLootBurst(centerX, centerY, 2, now);
    } else {
      enemy.hitFlashUntil = now + HIT_FLASH_DURATION;
    }
  }

  private checkCombat(now: number, orbs: Position[]): void {
    const alive = this.enemies.filter((e) => e.state !== "dead");
    const { x: px, y: py } = this.pos;

    if (!this.dash.active && this.prevDashActive) {
      for (const key of this.hitPairs) {
        if (key.startsWith("dash-")) this.hitPairs.delete(key);
      }
    }
    this.prevDashActive = this.dash.active;

    if (!this.roar.active && this.prevRoarActive) {
      for (const key of this.hitPairs) {
        if (key.startsWith("roar-")) this.hitPairs.delete(key);
      }
    }
    this.prevRoarActive = this.roar.active;

    if (!this.spin.active) this.spinHitTimes.clear();

    const hitOnce = (
      key: string,
      hit: (enemy: Enemy) => boolean,
      enemy: Enemy,
      damage: number,
      kx = 0,
      ky = 0,
    ) => {
      if (!hit(enemy) || this.hitPairs.has(key)) return;
      this.hitPairs.add(key);
      this.applyDamage(enemy.id, damage, now, kx, ky);
    };

    for (const effect of this.attackEffects) {
      for (const enemy of alive) {
        hitOnce(
          `sword-${effect.id}-${enemy.id}`,
          () =>
            aabb(
              effect.x - 5,
              effect.y - 5,
              30,
              30,
              enemy.x,
              enemy.y,
              enemy.width,
              enemy.height,
            ),
          enemy,
          DAMAGE_VALUES.sword,
        );
      }
    }

    for (const proj of this.projectiles) {
      for (const enemy of alive) {
        hitOnce(
          `fire-${proj.id}-${enemy.id}`,
          () =>
            aabb(
              proj.x - 12,
              proj.y - 12,
              24,
              24,
              enemy.x,
              enemy.y,
              enemy.width,
              enemy.height,
            ),
          enemy,
          DAMAGE_VALUES.fire,
        );
      }
    }

    if (this.dash.active) {
      for (const enemy of alive) {
        hitOnce(
          `dash-${enemy.id}`,
          () =>
            aabb(
              px,
              py,
              PLAYER_SIZE,
              PLAYER_SIZE,
              enemy.x,
              enemy.y,
              enemy.width,
              enemy.height,
            ),
          enemy,
          DAMAGE_VALUES.dash,
        );
      }
    }

    if (this.spin.active) {
      for (const enemy of alive) {
        if (now - (this.spinHitTimes.get(enemy.id) ?? 0) < SPIN_HIT_INTERVAL)
          continue;
        for (const orb of orbs) {
          if (
            aabb(
              orb.x,
              orb.y,
              20,
              20,
              enemy.x,
              enemy.y,
              enemy.width,
              enemy.height,
            )
          ) {
            this.spinHitTimes.set(enemy.id, now);
            this.applyDamage(enemy.id, DAMAGE_VALUES.spin, now);
            break;
          }
        }
      }
    }

    if (this.roar.active) {
      const pcx = px + PLAYER_SIZE / 2;
      const pcy = py + PLAYER_SIZE / 2;
      for (const enemy of alive) {
        const key = `roar-${enemy.id}`;
        if (this.hitPairs.has(key)) continue;
        const ecx = enemy.x + enemy.width / 2;
        const ecy = enemy.y + enemy.height / 2;
        const dx = ecx - pcx;
        const dy = ecy - pcy;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < this.roar.ringRadius + enemy.width / 2) {
          this.hitPairs.add(key);
          const norm = dist || 1;
          this.applyDamage(
            enemy.id,
            DAMAGE_VALUES.roar,
            now,
            (dx / norm) * ROAR_KNOCKBACK,
            (dy / norm) * ROAR_KNOCKBACK,
          );
        }
      }
    }
  }

  private checkObjectHits(
    now: number,
    orbs: Position[],
    events: GameEvent[],
  ): void {
    const pcx = this.pos.x + PLAYER_SIZE / 2;
    const pcy = this.pos.y + PLAYER_SIZE / 2;

    for (const obj of REACTIVE_OBJECTS) {
      if (
        (this.objectStates.get(obj.id) ?? "default") !== "default" ||
        obj.reactsTo.length === 0
      ) {
        continue;
      }

      let hit = false;
      if (obj.reactsTo.includes("sword")) {
        hit = this.attackEffects.some((effect) =>
          aabb(
            effect.x - 5,
            effect.y - 5,
            30,
            30,
            obj.x,
            obj.y,
            obj.width,
            obj.height,
          ),
        );
      }
      if (!hit && obj.reactsTo.includes("fire")) {
        hit = this.projectiles.some((proj) =>
          aabb(
            proj.x - 12,
            proj.y - 12,
            24,
            24,
            obj.x,
            obj.y,
            obj.width,
            obj.height,
          ),
        );
      }
      if (!hit && obj.reactsTo.includes("spin") && this.spin.active) {
        hit = orbs.some((orb) =>
          aabb(orb.x, orb.y, 20, 20, obj.x, obj.y, obj.width, obj.height),
        );
      }
      if (!hit && obj.reactsTo.includes("roar") && this.roar.active) {
        const dx = pcx - (obj.x + obj.width / 2);
        const dy = pcy - (obj.y + obj.height / 2);
        hit =
          Math.sqrt(dx * dx + dy * dy) < this.roar.ringRadius + obj.width / 2;
      }
      if (!hit) continue;

      this.objectStates.set(obj.id, "activated");
      if (obj.lootCount > 0) {
        this.spawnLootBurst(
          obj.x + obj.width / 2,
          obj.y + obj.height / 2,
          obj.lootCount,
          now,
        );
      }
      const activated: ReactiveObject = {
        ...obj,
        emoji: obj.activatedEmoji,
        dialogue: obj.activatedDialogue,
        objectState: "activated",
      };
      events.push({ type: "object-activated", object: activated });
    }
  }

  private updateEnemies(dt: number, now: number): void {
    this.enemies = this.enemies.filter(
      (enemy) =>
        !(
          enemy.state === "dead" &&
          enemy.deathStartedAt !== null &&
          now - enemy.deathStartedAt > ENEMY_DEATH_DURATION
        ),
    );

    const pcx = this.pos.x + PLAYER_SIZE / 2;
    const pcy = this.pos.y + PLAYER_SIZE / 2;

    for (const enemy of this.enemies) {
      if (enemy.state === "dead") continue;

      const dx = pcx - (enemy.x + enemy.width / 2);
      const dy = pcy - (enemy.y + enemy.height / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);

      let newX = enemy.x;
      let newY = enemy.y;

      if (dist < ENEMY_CHASE_RANGE) {
        enemy.state = "chase";
        const speed = enemy.speed * (dt / 16);
        const norm = dist || 1;
        newX += (dx / norm) * speed;
        newY += (dy / norm) * speed;
      } else {
        enemy.state = "patrol";
        const pdx = enemy.patrolTarget.x - enemy.x;
        const pdy = enemy.patrolTarget.y - enemy.y;
        const patrolDist = Math.sqrt(pdx * pdx + pdy * pdy);
        if (patrolDist < 5) {
          enemy.patrolTarget = randomPatrolTarget(enemy.spawnX, enemy.spawnY);
        } else {
          const speed = enemy.speed * 0.5 * (dt / 16);
          const norm = patrolDist || 1;
          newX += (pdx / norm) * speed;
          newY += (pdy / norm) * speed;
        }
      }

      enemy.x = clamp(newX, 0, BOUNDS.width - enemy.width);
      enemy.y = clamp(newY, 0, BOUNDS.height - enemy.height);
    }
  }

  private checkContactDamage(now: number): void {
    if (this.isInvincible(now) || this.isDead()) return;
    for (const enemy of this.enemies) {
      if (enemy.state === "dead") continue;
      if (
        aabb(
          this.pos.x,
          this.pos.y,
          PLAYER_SIZE,
          PLAYER_SIZE,
          enemy.x,
          enemy.y,
          enemy.width,
          enemy.height,
        )
      ) {
        this.invincibleUntil = now + INVINCIBILITY_DURATION;
        this.hp = Math.max(0, this.hp - CONTACT_DAMAGE);
        break;
      }
    }
  }

  private spawnLootBurst(
    x: number,
    y: number,
    count: number,
    now: number,
  ): void {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count;
      const dist = 20 + Math.random() * 15;
      this.gems.push({
        id: this.nextGemId++,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        createdAt: now,
      });
    }
  }

  private updateCollectibles(now: number): void {
    const pcx = this.pos.x + PLAYER_SIZE / 2;
    const pcy = this.pos.y + PLAYER_SIZE / 2;
    let collected = 0;
    const remaining = this.gems.filter((gem) => {
      if (now - gem.createdAt > GEM_LIFETIME) return false;
      const dx = pcx - gem.x;
      const dy = pcy - gem.y;
      if (Math.sqrt(dx * dx + dy * dy) < GEM_PICKUP_RANGE) {
        collected++;
        return false;
      }
      return true;
    });
    if (remaining.length !== this.gems.length) this.gems = remaining;
    this.score += collected;
  }

  private objects(): ReactiveObject[] {
    return REACTIVE_OBJECTS.filter(
      (obj) => (this.objectStates.get(obj.id) ?? "default") !== "consumed",
    ).map((obj) => {
      const state = this.objectStates.get(obj.id) ?? "default";
      return state === "activated"
        ? {
            ...obj,
            emoji: obj.activatedEmoji,
            dialogue: obj.activatedDialogue,
            objectState: state,
          }
        : { ...obj, objectState: state };
    });
  }
}
