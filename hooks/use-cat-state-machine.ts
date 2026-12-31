"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useState } from "react";
import { createCatRig, type CatFrame, type CatInputs } from "@/lib/cat-rig";

type CatStateMachineOptions = CatInputs & {
  /** Moves the model. Called outside React, so nothing re-renders. */
  onFrame: (frame: CatFrame) => void;
};

/**
 * Runs the cat's rig, one step per drawn frame. Its inputs are `mood`,
 * `isTimerRunning` and `energyLevel`. Only works inside a 3D canvas.
 */
export function useCatStateMachine({
  mood,
  isTimerRunning,
  energyLevel,
  onFrame,
}: CatStateMachineOptions) {
  const [rig] = useState(() =>
    createCatRig({ mood, isTimerRunning, energyLevel }),
  );

  useEffect(() => {
    rig.setInputs({ mood, isTimerRunning, energyLevel });
  }, [rig, mood, isTimerRunning, energyLevel]);

  useFrame((_, delta) => onFrame(rig.step(delta)));
}
