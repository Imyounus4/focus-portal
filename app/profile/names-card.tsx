import { Lock } from "lucide-react";
import { card } from "@/components/styles";
import { TextField } from "@/components/text-field";
import type { MemberNames } from "@/types/database";

const locked = "cursor-not-allowed opacity-75";

/** The user's names, which can't be edited once chosen. */
export function NamesCard({ names }: { names: MemberNames }) {
  return (
    <section className={`${card} flex flex-col gap-4`}>
      <div>
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Lock className="size-5 text-accent" aria-hidden="true" />
          Your names
        </h2>
        <p className="text-sm text-muted">These can&apos;t be changed.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          name="first_name"
          label="First name"
          value={names.first_name}
          inputClassName={locked}
          disabled
        />
        <TextField
          name="last_name"
          label="Last name"
          value={names.last_name}
          inputClassName={locked}
          disabled
        />
      </div>
      <TextField
        name="preferred_name"
        label="Preferred name"
        value={names.preferred_name}
        inputClassName={locked}
        hint="Everyone in your rooms sees this one. The other two are private."
        disabled
      />
    </section>
  );
}
