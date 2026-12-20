import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DragonEngine, type GameInput } from "./engine";
import { ATTACK_COOLDOWN, PLAYER_SIZE } from "./constants";
import type { Direction } from "./types";

const idle: GameInput = { isDirectionActive: () => false };
const held = (...directions: Direction[]): GameInput => ({
  isDirectionActive: (dir) => directions.includes(dir),
});

function step(engine: DragonEngine, ms: number, input: GameInput = idle) {
  const events = [];
  for (let elapsed = 0; elapsed < ms; elapsed += 16) {
    events.push(...engine.tick(16, input));
  }
  return events;
}

describe("DragonEngine", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("moves at the same speed regardless of frame rate", () => {
    const at60 = new DragonEngine();
    const at120 = new DragonEngine();
    at60.tick(16, held("right"));
    at120.tick(8, held("right"));
    at120.tick(8, held("right"));
    expect(at60.getSnapshot().player.x).toBeCloseTo(405);
    expect(at120.getSnapshot().player.x).toBeCloseTo(405);
  });

  it("stops the player at the arena bounds", () => {
    const engine = new DragonEngine({ x: 10, y: 300 });
    step(engine, 200, held("left"));
    expect(engine.getSnapshot().player.x).toBe(0);
  });

  it("lets a sword swing crack the chest once and drop loot", () => {
    // Stand just below the chest at (100, 100) and face up into it.
    const engine = new DragonEngine({ x: 100, y: 140 });
    engine.tick(16, held("up"));
    engine.performAttack();
    expect(engine.getSnapshot().isAttacking).toBe(true);
    const hits = engine.tick(16, idle);
    expect(hits).toHaveLength(1);
    expect(hits[0]).toMatchObject({
      type: "object-activated",
      object: { id: "chest1", objectState: "activated" },
    });
    const snap = engine.getSnapshot();
    expect(snap.gems.length + snap.score).toBe(3);
    expect(snap.objects.find((o) => o.id === "chest1")?.objectState).toBe(
      "activated",
    );

    // Cooldown blocks an immediate second swing, then allows a fresh one.
    const first = snap.attackEffects[0];
    engine.performAttack();
    expect(engine.getSnapshot().attackEffects).toHaveLength(1);
    vi.advanceTimersByTime(ATTACK_COOLDOWN + 1);
    engine.performAttack();
    const effects = engine.getSnapshot().attackEffects;
    expect(effects).toHaveLength(1);
    expect(effects[0].timestamp).toBeGreaterThan(first.timestamp);
  });

  it("shatters the rock with fire breath", () => {
    const engine = new DragonEngine({ x: 650, y: 200 });
    engine.tick(16, held("up"));
    engine.fireBreath();
    const events = engine.tick(16, idle);
    expect(events.map((e) => e.object.id)).toContain("rock1");
    const snap = engine.getSnapshot();
    expect(snap.objects.find((o) => o.id === "rock1")?.objectState).toBe(
      "activated",
    );
    expect(snap.gems.length + snap.score).toBe(3);
  });

  it("deals contact damage with a window of invincibility", () => {
    const engine = new DragonEngine({ x: 230, y: 400 });
    engine.tick(16, idle);
    expect(engine.getSnapshot().hp).toBe(4);
    expect(engine.getSnapshot().isInvincible).toBe(true);

    engine.tick(16, idle);
    expect(engine.getSnapshot().hp).toBe(4);

    vi.advanceTimersByTime(1000);
    engine.tick(16, idle);
    expect(engine.getSnapshot().hp).toBe(3);
  });

  it("heals without exceeding max hp", () => {
    const engine = new DragonEngine();
    engine.heal(2);
    expect(engine.getSnapshot().hp).toBe(5);
  });

  it("keeps the player inside the arena", () => {
    const engine = new DragonEngine({ x: 380, y: 300 });
    step(engine, 100, held("up"));
    const { player } = engine.getSnapshot();
    expect(player.y).toBeGreaterThanOrEqual(0);
    expect(player.x).toBeGreaterThanOrEqual(0);
    expect(player.x + PLAYER_SIZE).toBeLessThanOrEqual(800);
  });
});
