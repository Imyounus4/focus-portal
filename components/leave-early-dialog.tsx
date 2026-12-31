"use client";

import { useEffect, useRef } from "react";
import type { GroupMode } from "@/types/database";
import { ROOM_CAT_NAME } from "@/lib/cats";
import { CatFigure } from "./cat/cat-body";
import type { CatLook } from "@/lib/cats";
import { dangerButton, primaryButton } from "./styles";

type LeaveEarlyDialogProps = {
  isOpen: boolean;
  mode: GroupMode;
  minutesLeft: number;
  /** The cat that would be sad. */
  look: CatLook;
  onStay: () => void;
  onLeave: () => void;
};

/** Checks that finishing before the goal isn't an accident. */
export function LeaveEarlyDialog({
  isOpen,
  mode,
  minutesLeft,
  look,
  onStay,
  onLeave,
}: LeaveEarlyDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (isOpen) dialogRef.current?.showModal();
    else dialogRef.current?.close();
  }, [isOpen]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="leave-early-title"
      onClose={onStay}
      className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-3xl border border-line p-5 text-foreground backdrop:bg-black/60"
    >
      <div className="flex flex-col gap-4 text-center">
        <CatFigure look={look} pose="worried" className="mx-auto h-32" />
        <h2 id="leave-early-title" className="text-xl font-semibold">
          Finish early?
        </h2>
        <p className="text-muted">
          {minutesLeft} more min to reach the goal.{" "}
          {mode === "together"
            ? `If you stop now, ${ROOM_CAT_NAME} will be sad for the whole group.`
            : "If you stop now, your cat will be sad. Nobody else's will."}
        </p>
        <button type="button" onClick={onStay} className={primaryButton}>
          Keep Going
        </button>
        <button type="button" onClick={onLeave} className={dangerButton}>
          Finish Early
        </button>
      </div>
    </dialog>
  );
}
