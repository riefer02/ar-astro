import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Direction } from "@/lib/games/types";
import {
  ATTACK_DURATION,
  GAME_WIDTH,
  MOVEMENT_KEYS,
} from "@/lib/games/constants";
import {
  DragonEngine,
  type GameEvent,
  type GameInput,
  type GameSnapshot,
} from "@/lib/games/engine";

interface GameActions {
  attack(): void;
  fire(): void;
  dash(): void;
  spin(): void;
  roar(): void;
  heal(amount: number): void;
  activateObject(id: string): void;
  consumeObject(id: string): void;
  getFacingObject(): ReturnType<DragonEngine["getFacingObject"]>;
}

const PREVENT_DEFAULT_KEYS = new Set([" ", "e", "shift", "f"]);

export function useDragonGame({
  paused,
  onKeyDown,
  onEvent,
}: {
  paused: boolean;
  onKeyDown?: (key: string) => void;
  onEvent?: (event: GameEvent) => void;
}) {
  const engineRef = useRef<DragonEngine | null>(null);
  if (!engineRef.current) engineRef.current = new DragonEngine();
  const engine = engineRef.current;

  const [snapshot, setSnapshot] = useState<GameSnapshot>(() =>
    engine.getSnapshot(),
  );
  const sync = useCallback(() => setSnapshot(engine.getSnapshot()), [engine]);

  const onKeyDownRef = useRef(onKeyDown);
  const onEventRef = useRef(onEvent);
  const keysRef = useRef(new Set<string>());
  const touchDirectionRef = useRef<Direction | null>(null);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    onKeyDownRef.current = onKeyDown;
    onEventRef.current = onEvent;
  });

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      keysRef.current.add(key);
      if (PREVENT_DEFAULT_KEYS.has(key)) e.preventDefault();
      onKeyDownRef.current?.(key);
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  const isDead = snapshot.isDead;

  useEffect(() => {
    if (paused || isDead) return;

    let frame = 0;
    let lastTime = 0;
    const input: GameInput = {
      isDirectionActive(dir) {
        if (touchDirectionRef.current === dir) return true;
        for (const key of MOVEMENT_KEYS[dir]) {
          if (keysRef.current.has(key)) return true;
        }
        return false;
      },
    };

    const loop = (time: number) => {
      const delta = lastTime ? time - lastTime : 16;
      lastTime = time;
      const events = engine.tick(delta, input);
      for (const event of events) onEventRef.current?.(event);
      setSnapshot(engine.getSnapshot());
      frame = requestAnimationFrame(loop);
    };

    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [paused, isDead, engine]);

  useEffect(
    () => () => {
      for (const timer of timersRef.current) window.clearTimeout(timer);
    },
    [],
  );

  const actions = useMemo<GameActions>(
    () => ({
      attack() {
        engine.performAttack();
        sync();
        // Re-sync when the swing ends so the indicator clears even if paused.
        timersRef.current.push(
          window.setTimeout(sync, ATTACK_DURATION),
          window.setTimeout(sync, ATTACK_DURATION + 100),
        );
      },
      fire() {
        engine.fireBreath();
        sync();
      },
      dash() {
        engine.wingDash();
        sync();
      },
      spin() {
        engine.spinAttack();
        sync();
      },
      roar() {
        engine.dragonRoar();
        sync();
      },
      heal(amount) {
        engine.heal(amount);
        sync();
      },
      activateObject(id) {
        engine.activateObject(id);
        sync();
      },
      consumeObject(id) {
        engine.consumeObject(id);
        sync();
      },
      getFacingObject: () => engine.getFacingObject(),
    }),
    [engine, sync],
  );

  const touch = useMemo(
    () => ({
      onDpadStart(dir: Direction) {
        touchDirectionRef.current = dir;
      },
      onDpadEnd() {
        touchDirectionRef.current = null;
      },
    }),
    [],
  );

  // Responsive scaling: keep the fixed 800px canvas inside its container.
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.min(1, entry.contentRect.width / GAME_WIDTH));
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Touch-primary devices get on-screen controls. Fall back to touch points and
  // flip on as soon as any touch input is seen, since some browsers report
  // coarse/hover media features inconsistently.
  const [isTouchDevice, setIsTouchDevice] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(pointer: coarse)").matches ||
      window.matchMedia("(hover: none)").matches ||
      navigator.maxTouchPoints > 0
    );
  });
  useEffect(() => {
    const queries = [
      window.matchMedia("(pointer: coarse)"),
      window.matchMedia("(hover: none)"),
    ];
    const handler = () =>
      setIsTouchDevice(
        queries.some((q) => q.matches) || navigator.maxTouchPoints > 0,
      );
    for (const query of queries) query.addEventListener("change", handler);
    const enableOnTouch = () => setIsTouchDevice(true);
    window.addEventListener("touchstart", enableOnTouch, {
      once: true,
      passive: true,
    });
    return () => {
      for (const query of queries) query.removeEventListener("change", handler);
      window.removeEventListener("touchstart", enableOnTouch);
    };
  }, []);

  return {
    containerRef,
    scale,
    isTouchDevice,
    snapshot,
    actions,
    touch,
  };
}
