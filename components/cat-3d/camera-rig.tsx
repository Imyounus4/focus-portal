"use client";

import { useFrame } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import { MathUtils } from "three";

const DISTANCE = 12.4;
const LOOK_AT_Y = 1.72;
const HEIGHT_ANGLE = 0.13;
/** How far the camera swings, in radians. */
const SWING = { across: 0.13, up: 0.05 };
/** Tilting the device this many degrees gives the full swing. */
const FULL_TILT = 22;

const limit = (value: number) => MathUtils.clamp(value, -1, 1);

/**
 * Swings the camera a little around the cat, following the pointer, the
 * device's tilt, or scrolling where there is neither.
 */
export function CameraRig() {
  const target = useRef({ x: 0, y: 0 });
  const current = useRef({ x: 0, y: 0 });

  useEffect(() => {
    let rest: { x: number; y: number } | null = null;
    let hasTilt = false;

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      target.current.x = limit((event.clientX / window.innerWidth) * 2 - 1);
      target.current.y = limit((event.clientY / window.innerHeight) * 2 - 1);
    };
    const onScroll = () => {
      if (!hasTilt) target.current.y = limit(window.scrollY / 300);
    };
    const onTilt = ({ beta, gamma }: DeviceOrientationEvent) => {
      if (beta === null || gamma === null) return;
      hasTilt = true;
      // Turning the device round swaps which way is across.
      const turn = MathUtils.degToRad(window.screen.orientation?.angle ?? 0);
      const x = gamma * Math.cos(turn) + beta * Math.sin(turn);
      const y = beta * Math.cos(turn) - gamma * Math.sin(turn);
      // However it is being held becomes the middle, slowly.
      rest ??= { x, y };
      rest.x += (x - rest.x) * 0.004;
      rest.y += (y - rest.y) * 0.004;
      target.current.x = limit((x - rest.x) / FULL_TILT);
      target.current.y = limit((y - rest.y) / FULL_TILT);
    };
    const onTurned = () => {
      rest = null;
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("deviceorientation", onTilt);
    window.addEventListener("orientationchange", onTurned);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("deviceorientation", onTilt);
      window.removeEventListener("orientationchange", onTurned);
    };
  }, []);

  useFrame(({ camera }, delta) => {
    const dt = Math.min(delta, 0.1);
    const now = current.current;
    now.x = MathUtils.damp(now.x, target.current.x, 3.5, dt);
    now.y = MathUtils.damp(now.y, target.current.y, 3.5, dt);
    const across = now.x * SWING.across;
    const up = HEIGHT_ANGLE + now.y * SWING.up;
    camera.position.set(
      Math.sin(across) * Math.cos(up) * DISTANCE,
      LOOK_AT_Y + Math.sin(up) * DISTANCE,
      Math.cos(across) * Math.cos(up) * DISTANCE,
    );
    camera.lookAt(0, LOOK_AT_Y, 0);
  });

  return null;
}
