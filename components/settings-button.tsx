"use client";

import { Settings } from "lucide-react";
import { useState } from "react";
import { SettingsModal } from "./SettingsModal";
import { secondaryButton } from "./styles";

export function SettingsButton() {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="AI Settings"
        onClick={() => setIsOpen(true)}
        className={`${secondaryButton} size-12 px-0!`}
      >
        <Settings className="size-5" aria-hidden="true" />
      </button>
      <SettingsModal isOpen={isOpen} onClose={() => setIsOpen(false)} />
    </>
  );
}
