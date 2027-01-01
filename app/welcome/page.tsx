import { Flame, GraduationCap, Timer, Users } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CatFigure } from "@/components/cat/cat-body";
import { card, primaryButton, secondaryButton } from "@/components/styles";
import { ROOM_CAT } from "@/lib/cats";

export const metadata: Metadata = {
  title: "Welcome",
  description:
    "A calm focus timer, study rooms with friends, and flashcards made from your own notes.",
};

const FEATURES = [
  {
    href: "/",
    icon: Timer,
    title: "Solo timer",
    text: "One tap to start. No account needed.",
  },
  {
    href: "/dashboard",
    icon: Users,
    title: "Study rooms",
    text: "See friends' timers live, wherever they are.",
  },
  {
    href: "/study",
    icon: GraduationCap,
    title: "Flashcards",
    text: "Made from your notes, and back when you need them.",
  },
  {
    href: "/dashboard",
    icon: Flame,
    title: "Streaks",
    text: "Study a little each day and watch it add up.",
  },
];

const STEPS = [
  {
    title: "Focus",
    text: "Start the timer. Everything else on the screen goes away.",
  },
  {
    title: "Add a note or a photo",
    text: "A rough note or a page of your handwriting is enough.",
  },
  {
    title: "Remember it",
    text: "Get flashcards and a quiz, then review a few each day.",
  },
];

export default function WelcomePage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-14 px-5 pt-8 pb-16">
      <section className="flex flex-col items-center gap-5 text-center">
        <CatFigure look={ROOM_CAT} mood="asleep" className="h-40" />
        <h1 className="text-4xl font-bold tracking-tight text-balance sm:text-6xl">
          Study in peace. <span className="text-accent">Remember more.</span>
        </h1>
        <p className="max-w-md text-lg text-balance text-muted">
          A calm timer, rooms to study with friends, and flashcards made from
          your own notes.
        </p>
        <div className="flex w-full max-w-sm flex-col gap-3">
          <Link href="/" className={`${primaryButton} min-h-14 text-lg`}>
            Start Focusing
          </Link>
          <Link
            href="/login?mode=signup"
            className={`${secondaryButton} min-h-14`}
          >
            Create an Account
          </Link>
        </div>
      </section>

      <section aria-label="What's inside">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4">
          {FEATURES.map(({ href, icon: Icon, title, text }) => (
            <li key={title}>
              <Link
                href={href}
                className={`${card} flex h-full flex-col gap-2`}
              >
                <Icon className="size-6 text-accent" aria-hidden="true" />
                <span className="font-bold">{title}</span>
                <span className="text-sm text-muted">{text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-5">
        <h2 className="text-2xl font-bold">How it works</h2>
        <ol className="flex flex-col gap-5">
          {STEPS.map(({ title, text }, index) => (
            <li key={title} className="flex gap-4">
              <span
                aria-hidden="true"
                className="flex size-9 shrink-0 items-center justify-center rounded-full bg-accent font-bold text-accent-ink"
              >
                {index + 1}
              </span>
              <div>
                <h3 className="font-bold">{title}</h3>
                <p className="text-muted">{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
    </main>
  );
}
