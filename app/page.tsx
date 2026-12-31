import Link from "next/link";
import { NamesGate } from "@/components/names/names-gate";
import { SoloTimer } from "@/components/SoloTimer";
import { TopNav } from "@/components/top-nav";
import { defaultCat, loadCats } from "@/lib/cats";
import { createClient } from "@/utils/supabase/server";

const link =
  "inline-flex min-h-12 items-center px-1 font-semibold text-accent underline underline-offset-4";

export default async function SoloPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const cats = user ? await loadCats(supabase, [user.id]) : {};

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 pt-6 pb-12">
      <TopNav />
      <SoloTimer
        user={
          user && { id: user.id, look: cats[user.id] ?? defaultCat(user.id) }
        }
      />
      {user ? (
        <NamesGate userId={user.id} />
      ) : (
        <p className="text-center text-muted">
          Want to save sessions and study with friends?{" "}
          <Link href="/login?next=/" className={link}>
            Sign in
          </Link>{" "}
          or{" "}
          <Link href="/login?mode=signup&next=/" className={link}>
            create an account
          </Link>
        </p>
      )}
    </main>
  );
}
