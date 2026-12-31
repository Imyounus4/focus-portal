import { NotebookPen, Timer, Users } from "lucide-react";
import Link from "next/link";
import { CozyCatStage } from "@/components/cat/cozy-cat-stage";
import { ROOM_CAT } from "@/lib/cats";
import { primaryButton, secondaryButton } from "@/components/styles";

const features = [
  {
    icon: Users,
    title: "Shared rooms",
    body: "Create a room, send the invite code, and sit down to work together from anywhere.",
  },
  {
    icon: Timer,
    title: "Live timers",
    body: "See who is focusing right now. Everyone's timer stays in sync across devices.",
  },
  {
    icon: NotebookPen,
    title: "AI recaps",
    body: "Drop a messy note when you finish and get back a clean summary of what you did.",
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-5 pt-6 pb-12">
      <p className="text-lg font-bold">Focus Portal</p>

      <section className="flex flex-col gap-6 py-10 sm:py-14">
        <h1 className="max-w-2xl text-4xl leading-tight font-bold tracking-tight text-balance sm:text-6xl">
          Focus together. Keep the cat happy.
        </h1>
        <p className="max-w-xl text-lg text-muted">
          Join a focus room with friends and study side by side. While you all
          focus, the cat sleeps soundly. If someone quits early, it gets sad.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Link href="/login?mode=signup" className={primaryButton}>
            Get Started
          </Link>
          <Link href="/login" className={secondaryButton}>
            Sign In
          </Link>
        </div>
      </section>

      <CozyCatStage
        look={ROOM_CAT}
        mood="asleep"
        isTimerRunning
        energyLevel={0.6}
        speech="Shh. Everyone is focusing."
        className="mb-10 h-80 sm:h-[26rem]"
      />

      <ul className="grid gap-8 sm:grid-cols-3">
        {features.map(({ icon: Icon, title, body }) => (
          <li key={title} className="flex flex-col gap-2">
            <Icon className="size-6 text-accent" aria-hidden="true" />
            <h2 className="text-lg font-semibold">{title}</h2>
            <p className="text-muted">{body}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
