"use client";

import { Plus } from "lucide-react";
import { useState } from "react";
import { secondaryButton } from "@/components/styles";
import { CreateRoomForm } from "./create-room-form";
import { JoinRoomForm } from "./join-room-form";

/** One button that opens both ways to get into a room. */
export function AddRoom({ isOpenAtFirst }: { isOpenAtFirst: boolean }) {
  const [isOpen, setIsOpen] = useState(isOpenAtFirst);

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={secondaryButton}
      >
        <Plus className="size-5" aria-hidden="true" />
        Add a Room
      </button>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <CreateRoomForm />
      <JoinRoomForm />
    </div>
  );
}
