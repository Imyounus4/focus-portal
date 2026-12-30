import type { FormState } from "@/lib/form-state";

export function FormMessage({ error, notice }: FormState) {
  if (error) {
    return (
      <p role="alert" className="text-sm font-medium text-danger">
        {error}
      </p>
    );
  }
  if (notice) {
    return (
      <p role="status" className="text-sm font-medium text-accent">
        {notice}
      </p>
    );
  }
  return null;
}
