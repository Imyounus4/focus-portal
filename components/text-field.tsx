import type { ComponentProps } from "react";

type TextFieldProps = Omit<ComponentProps<"input">, "id" | "className"> & {
  name: string;
  label: string;
  hint?: string;
  inputClassName?: string;
};

export function TextField({
  name,
  label,
  hint,
  inputClassName = "",
  ...input
}: TextFieldProps) {
  const hintId = hint ? `${name}-hint` : undefined;

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={name} className="text-sm font-medium">
        {label}
      </label>
      {/* text-base (16px) stops iOS Safari from zooming in on focus. */}
      <input
        id={name}
        name={name}
        aria-describedby={hintId}
        className={`min-h-12 w-full rounded-2xl border border-line bg-background/70 px-4 text-base placeholder:text-muted ${inputClassName}`}
        {...input}
      />
      {hint && (
        <p id={hintId} className="text-sm text-muted">
          {hint}
        </p>
      )}
    </div>
  );
}
