import { memo, useRef, type PointerEvent as ReactPointerEvent } from "react";
import type { Direction } from "@/lib/games/types";

interface TouchControlsProps {
  onDpadStart: (dir: Direction) => void;
  onDpadEnd: () => void;
  onAttack: () => void;
  onInteract: () => void;
  onFire: () => void;
  onDash: () => void;
  onSpin: () => void;
  onRoar: () => void;
}

const buttonClass =
  "touch-none select-none rounded-lg border border-border bg-foreground/80 text-background active:bg-foreground [-webkit-touch-callout:none]";

function DpadButton({
  direction,
  label,
  activePointerRef,
  onDpadStart,
  onDpadEnd,
}: {
  direction: Direction;
  label: string;
  activePointerRef: React.MutableRefObject<number | null>;
  onDpadStart: (dir: Direction) => void;
  onDpadEnd: () => void;
}) {
  const handleDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if (activePointerRef.current !== null) return;
    activePointerRef.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    onDpadStart(direction);
  };

  const handleUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    activePointerRef.current = null;
    onDpadEnd();
  };

  return (
    <button
      type="button"
      className={`${buttonClass} flex h-11 w-11 items-center justify-center text-xl sm:h-14 sm:w-14`}
      onPointerDown={handleDown}
      onPointerUp={handleUp}
      onPointerCancel={handleUp}
      onLostPointerCapture={handleUp}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`Move ${direction}`}
    >
      {label}
    </button>
  );
}

function ActionButton({
  label,
  ariaLabel,
  onPress,
}: {
  label: string;
  ariaLabel: string;
  onPress: () => void;
}) {
  const handleDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    onPress();
  };

  return (
    <button
      type="button"
      className={`${buttonClass} flex h-11 w-11 items-center justify-center rounded-full text-xl sm:h-[52px] sm:w-[52px]`}
      onPointerDown={handleDown}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={ariaLabel}
    >
      {label}
    </button>
  );
}

export const TouchControls = memo(function TouchControls({
  onDpadStart,
  onDpadEnd,
  onAttack,
  onInteract,
  onFire,
  onDash,
  onSpin,
  onRoar,
}: TouchControlsProps) {
  const activePointerRef = useRef<number | null>(null);

  return (
    <div
      className="flex w-full max-w-[420px] touch-none select-none flex-wrap items-center justify-center gap-x-6 gap-y-3 px-2 py-3 sm:px-4"
      style={{ touchAction: "none" }}
    >
      {/* D-pad */}
      <div className="grid grid-cols-3 grid-rows-3 gap-1">
        <div />
        <DpadButton
          direction="up"
          label="▲"
          activePointerRef={activePointerRef}
          onDpadStart={onDpadStart}
          onDpadEnd={onDpadEnd}
        />
        <div />
        <DpadButton
          direction="left"
          label="◀"
          activePointerRef={activePointerRef}
          onDpadStart={onDpadStart}
          onDpadEnd={onDpadEnd}
        />
        <div />
        <DpadButton
          direction="right"
          label="▶"
          activePointerRef={activePointerRef}
          onDpadStart={onDpadStart}
          onDpadEnd={onDpadEnd}
        />
        <div />
        <DpadButton
          direction="down"
          label="▼"
          activePointerRef={activePointerRef}
          onDpadStart={onDpadStart}
          onDpadEnd={onDpadEnd}
        />
        <div />
      </div>

      {/* Action buttons — 3×2 grid */}
      <div className="grid grid-cols-3 gap-1.5">
        <ActionButton label="💬" ariaLabel="Interact" onPress={onInteract} />
        <ActionButton label="⚔️" ariaLabel="Attack" onPress={onAttack} />
        <ActionButton label="🔥" ariaLabel="Fire Breath" onPress={onFire} />
        <ActionButton label="💨" ariaLabel="Wing Dash" onPress={onDash} />
        <ActionButton label="🌀" ariaLabel="Spin Attack" onPress={onSpin} />
        <ActionButton label="📢" ariaLabel="Dragon Roar" onPress={onRoar} />
      </div>
    </div>
  );
});
