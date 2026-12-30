"use client";

import { LoaderCircle } from "lucide-react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { dangerButton, primaryButton, secondaryButton } from "./styles";

const variants = {
  primary: primaryButton,
  secondary: secondaryButton,
  danger: dangerButton,
};

type SubmitButtonProps = {
  children: ReactNode;
  variant?: keyof typeof variants;
  className?: string;
};

export function SubmitButton({
  children,
  variant = "primary",
  className = "",
}: SubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`${variants[variant]} ${className}`}
    >
      {pending && (
        <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
      )}
      {children}
    </button>
  );
}
