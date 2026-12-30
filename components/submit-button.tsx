"use client";

import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { primaryButton, secondaryButton } from "./styles";

type SubmitButtonProps = {
  children: ReactNode;
  variant?: "primary" | "secondary";
  className?: string;
};

export function SubmitButton({
  children,
  variant = "primary",
  className = "",
}: SubmitButtonProps) {
  const { pending } = useFormStatus();
  const style = variant === "primary" ? primaryButton : secondaryButton;

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`${style} ${className}`}
    >
      {pending && (
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}
