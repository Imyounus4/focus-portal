"use client";

import { useAnimationFrame } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { createCatRig, type CatFrame, type CatInputs } from "@/lib/cat-rig";

type CatStateMachineOptions = CatInputs & {
  /** False while the cat is off the screen, to rest the processor. */
  isVisible: boolean;
  /** Draws a frame. Called outside React, so nothing re-renders. */
  onFrame: (frame: CatFrame) => void;
};

/**
 * Runs the cat's rig, one step per display frame. It takes the same kind of
 * inputs a Rive state machine would: `mood`, `isTimerRunning` and `energyLevel`.
 */
export function useCatStateMachine({
  mood,
  isTimerRunning,
  energyLevel,
  isVisible,
  onFrame,
}: CatStateMachineOptions) {
  const [rig] = useState(() =>
    createCatRig({ mood, isTimerRunning, energyLevel }),
  );
  const wasDrawn = useRef(false);

  useEffect(() => {
    rig.setInputs({ mood, isTimerRunning, energyLevel });
  }, [rig, mood, isTimerRunning, energyLevel]);

  useAnimationFrame((_, delta) => {
    if (!isVisible && wasDrawn.current) return;
    wasDrawn.current = true;
    onFrame(rig.step(delta / 1000));
  });
}
