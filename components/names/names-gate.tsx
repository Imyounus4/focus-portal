import { loadMemberNames } from "@/lib/member-names";
import { NamesDialog } from "./names-dialog";

/** Shows the names pop-up to anyone who hasn't chosen theirs yet. */
export async function NamesGate({ userId }: { userId: string }) {
  const names = await loadMemberNames(userId);
  return names === null ? <NamesDialog /> : null;
}
