import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import type { ReactiveObject } from "@/lib/games/types";
import {
  GAME_WIDTH,
  GAME_HEIGHT,
  ALL_MOVEMENT_KEYS,
  ATTACK_KEYS,
  INTERACT_KEYS,
  CLOSE_DIALOGUE_KEYS,
  FIRE_KEYS,
  DASH_KEYS,
  SPIN_KEYS,
  ROAR_KEYS,
  SECRET_GEM_TARGET,
  TOTAL_ENEMIES,
} from "@/lib/games/constants";
import type { GameEvent } from "@/lib/games/engine";
import { useDragonGame } from "@/hooks/games/useDragonGame";
import { GameCanvas } from "./GameCanvas";
import { GameUI } from "./GameUI";
import { TouchControls } from "./TouchControls";

export function DragonGame() {
  const [gameKey, setGameKey] = useState(0);
  const handleRestart = useCallback(() => setGameKey((k) => k + 1), []);
  return <DragonGameInner key={gameKey} onRestart={handleRestart} />;
}

function DragonGameInner({ onRestart }: { onRestart: () => void }) {
  const [dialogue, setDialogue] = useState<string | null>(null);
  const [dialogueTarget, setDialogueTarget] = useState<string | null>(null);
  const [showControls, setShowControls] = useState(true);
  const [victoryOpen, setVictoryOpen] = useState(false);

  const keyHandlerRef = useRef<(key: string) => void>(() => {});
  const eventHandlerRef = useRef<(event: GameEvent) => void>(() => {});

  const { containerRef, scale, isTouchDevice, snapshot, actions, touch } =
    useDragonGame({
      paused: !!dialogue || victoryOpen,
      onKeyDown: (key) => keyHandlerRef.current(key),
      onEvent: (event) => eventHandlerRef.current(event),
    });

  const objectActivated = (id: string) =>
    snapshot.objects.some(
      (obj) => obj.id === id && obj.objectState === "activated",
    );
  const chestOpened = objectActivated("chest1");
  const rockShattered = objectActivated("rock1");
  const enemiesRemaining = snapshot.enemies.filter(
    (enemy) => enemy.state !== "dead",
  ).length;
  const questSteps = useMemo(
    () => [
      {
        id: "chest",
        label: "Crack open the treasure chest",
        complete: chestOpened,
      },
      {
        id: "rock",
        label: "Shatter the mysterious rock",
        complete: rockShattered,
      },
      {
        id: "enemies",
        label: `Cull the cave creatures (${TOTAL_ENEMIES - enemiesRemaining}/${TOTAL_ENEMIES})`,
        complete: enemiesRemaining === 0,
      },
      {
        id: "gems",
        label: `Gather dragon gems (${Math.min(snapshot.score, SECRET_GEM_TARGET)}/${SECRET_GEM_TARGET})`,
        complete: snapshot.score >= SECRET_GEM_TARGET,
      },
    ],
    [chestOpened, rockShattered, enemiesRemaining, snapshot.score],
  );
  const doorUnlocked = questSteps.every((step) => step.complete);

  const closeDialogue = useCallback(() => {
    setDialogue(null);
    setDialogueTarget(null);
  }, []);

  const questUnlockedRef = useRef(false);
  useEffect(() => {
    if (!doorUnlocked || questUnlockedRef.current) return;
    questUnlockedRef.current = true;
    actions.activateObject("door1");
    setDialogue(
      "The ancient gate shudders awake.\nA portal blooms in the north wall.\nReturn to it and press E to escape.",
    );
    setDialogueTarget("Ancient Gate");
  }, [doorUnlocked, actions]);

  useEffect(() => {
    eventHandlerRef.current = (event) => {
      if (event.type === "object-activated") {
        setDialogue(event.object.activatedDialogue);
        setDialogueTarget(event.object.name);
      }
    };
  }, []);

  const handleInteract = useCallback(() => {
    const facing = actions.getFacingObject();
    if (!facing) return;

    if (facing.id === "door1") {
      if (doorUnlocked) {
        closeDialogue();
        setVictoryOpen(true);
        setDialogueTarget("Ancient Gate");
        return;
      }

      const remainingSteps = questSteps
        .filter((step) => !step.complete)
        .map((step) => `• ${step.label}`)
        .join("\n");
      setDialogue(
        `The gate rejects you.\n${remainingSteps || "• Something still feels unfinished."}`,
      );
      setDialogueTarget("Ancient Gate");
      return;
    }

    if (
      facing.healAmount &&
      facing.healAmount > 0 &&
      facing.objectState === "default"
    ) {
      actions.heal(facing.healAmount);
      actions.consumeObject(facing.id);
      setDialogue(`You drank the potion! +${facing.healAmount} HP`);
      setDialogueTarget(facing.name);
      return;
    }

    setDialogue(facing.dialogue);
    setDialogueTarget(facing.name);
  }, [actions, closeDialogue, doorUnlocked, questSteps]);

  const handleAttack = useCallback(() => {
    if (!dialogue) actions.attack();
  }, [actions, dialogue]);

  const dismissControls = useCallback(() => {
    if (showControls) setShowControls(false);
  }, [showControls]);

  useEffect(() => {
    keyHandlerRef.current = (key: string) => {
      if (snapshot.isDead || victoryOpen) return;

      if (dialogue) {
        if (CLOSE_DIALOGUE_KEYS.has(key)) closeDialogue();
        return;
      }

      if (ATTACK_KEYS.has(key)) handleAttack();
      if (INTERACT_KEYS.has(key)) handleInteract();

      if (FIRE_KEYS.has(key)) actions.fire();
      else if (DASH_KEYS.has(key)) actions.dash();
      else if (SPIN_KEYS.has(key)) actions.spin();
      else if (ROAR_KEYS.has(key)) actions.roar();

      if (showControls && ALL_MOVEMENT_KEYS.has(key)) setShowControls(false);
    };
  });

  const handleTouchAttack = useCallback(() => {
    dismissControls();
    if (victoryOpen) return;
    if (dialogue) {
      closeDialogue();
      return;
    }
    handleAttack();
  }, [dialogue, closeDialogue, handleAttack, dismissControls, victoryOpen]);

  const handleTouchInteract = useCallback(() => {
    dismissControls();
    if (victoryOpen) return;
    if (dialogue) {
      closeDialogue();
      return;
    }
    handleInteract();
  }, [dialogue, closeDialogue, handleInteract, dismissControls, victoryOpen]);

  const touchPower = useCallback(
    (action: () => void) => {
      dismissControls();
      if (dialogue || snapshot.isDead || victoryOpen) return;
      action();
    },
    [dialogue, snapshot.isDead, dismissControls, victoryOpen],
  );

  const handleTouchFire = useCallback(
    () => touchPower(actions.fire),
    [touchPower, actions],
  );
  const handleTouchDash = useCallback(
    () => touchPower(actions.dash),
    [touchPower, actions],
  );
  const handleTouchSpin = useCallback(
    () => touchPower(actions.spin),
    [touchPower, actions],
  );
  const handleTouchRoar = useCallback(
    () => touchPower(actions.roar),
    [touchPower, actions],
  );

  const facingObject: ReactiveObject | null =
    !dialogue && !victoryOpen ? snapshot.facingObject : null;

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={containerRef}
        className="w-full max-w-[800px]"
        style={{ height: GAME_HEIGHT * scale }}
      >
        <div
          style={{
            width: GAME_WIDTH,
            height: GAME_HEIGHT,
            transformOrigin: "top left",
            transform: `scale(${scale})`,
          }}
        >
          <GameCanvas
            game={snapshot}
            isVictory={victoryOpen}
            onRestart={onRestart}
          >
            <GameUI
              dialogue={dialogue}
              dialogueTarget={dialogueTarget}
              facingObject={facingObject}
              showControls={showControls}
              onCloseDialogue={closeDialogue}
              isTouchDevice={isTouchDevice}
              questSteps={questSteps}
              doorUnlocked={doorUnlocked}
            />
          </GameCanvas>
        </div>
      </div>

      {isTouchDevice && (
        <TouchControls
          onDpadStart={touch.onDpadStart}
          onDpadEnd={touch.onDpadEnd}
          onAttack={handleTouchAttack}
          onInteract={handleTouchInteract}
          onFire={handleTouchFire}
          onDash={handleTouchDash}
          onSpin={handleTouchSpin}
          onRoar={handleTouchRoar}
        />
      )}

      <div className="max-w-[800px] text-center text-sm text-muted-foreground">
        <p className="font-semibold">Dragon Quest</p>
        {isTouchDevice ? (
          <p>
            Use the D-pad to move. Tap {"\u2694\uFE0F"} to attack,{" "}
            {"\uD83D\uDCAC"} to interact, {"\uD83D\uDD25"} fire breath,{" "}
            {"\uD83D\uDCA8"} dash, {"\uD83C\uDF00"} spin, {"\uD83D\uDCE2"} roar.
            Wake the gate to finish the hidden quest.
          </p>
        ) : (
          <p>
            WASD to move, SPACE to attack, E to interact. Powers: Q fire, Shift
            dash, R spin, F roar. Wake the gate to complete the hidden quest.
          </p>
        )}
      </div>
    </div>
  );
}
