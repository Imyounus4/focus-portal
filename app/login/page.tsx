import type { Metadata } from "next";
import Link from "next/link";
import { CatFigure } from "@/components/cat/cat-body";
import { card } from "@/components/styles";
import { safePath } from "@/lib/safe-path";
import { AuthForm, type AuthMode } from "./auth-form";

export const metadata: Metadata = { title: "Sign In" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const mode: AuthMode = params.mode === "signup" ? "signup" : "signin";
  const next = safePath(params.next);
  const isSignUp = mode === "signup";

  const switchParams = new URLSearchParams({ next });
  if (!isSignUp) switchParams.set("mode", "signup");

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-6 pb-12">
      <Link
        href="/"
        className="inline-flex min-h-12 items-center self-start text-lg font-bold"
      >
        Focus Portal
      </Link>

      <h1 className="mt-6 text-3xl font-bold tracking-tight">
        {isSignUp ? "Create your account" : "Welcome back"}
      </h1>

      <CatFigure
        look={{ coat: "ginger", accessory: "bell" }}
        mood={isSignUp ? "awake" : "asleep"}
        className="-mb-3 h-36 self-center"
      />
      <div className={card}>
        {/* The key resets the form's messages when switching modes. */}
        <AuthForm
          key={mode}
          mode={mode}
          next={next}
          notice={
            params.confirmed === "1"
              ? "Email link opened. Sign in to continue."
              : undefined
          }
        />
      </div>

      <p className="mt-6 text-center text-muted">
        {isSignUp ? "Already have an account?" : "New here?"}{" "}
        <Link
          href={`/login?${switchParams}`}
          className="inline-flex min-h-12 items-center px-1 font-semibold text-accent underline underline-offset-4"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </main>
  );
}
