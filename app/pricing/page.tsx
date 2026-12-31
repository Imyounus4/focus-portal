import { Check } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProBadge } from "@/components/pro-badge";
import { card, primaryButton } from "@/components/styles";
import {
  FREE_DAILY_RECAPS,
  FREE_ROOM_LIMIT,
  PRO_PRICE_LABEL,
} from "@/lib/plans";
import { createClient } from "@/utils/supabase/server";
import { PricingCheckout } from "./pricing-checkout";

export const metadata: Metadata = {
  title: "Pricing",
  description: `Start free, or get unlimited rooms and AI recaps for a one-time ${PRO_PRICE_LABEL}.`,
};

const FREE_FEATURES = [
  `Create ${FREE_ROOM_LIMIT} room`,
  "Join as many rooms as you like",
  `${FREE_DAILY_RECAPS} AI recaps a day`,
  "Live timers, streaks and leaderboards",
];

const PRO_FEATURES = [
  "Create unlimited rooms",
  "Unlimited AI recaps",
  "PRO badge next to your name",
  "Everything in Free",
];

function FeatureList({ features }: { features: string[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {features.map((feature) => (
        <li key={feature} className="flex gap-3">
          <Check
            className="mt-0.5 size-5 shrink-0 text-focus"
            aria-hidden="true"
          />
          {feature}
        </li>
      ))}
    </ul>
  );
}

export default async function PricingPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const profile = user
    ? await supabase
        .from("profiles")
        .select("is_pro")
        .eq("id", user.id)
        .maybeSingle()
    : null;
  if (profile?.error) {
    console.error("Could not load plan:", profile.error.message);
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-5 pt-6 pb-12">
      <Link
        href={user ? "/dashboard" : "/"}
        className="inline-flex min-h-12 items-center self-start font-medium text-muted hover:text-foreground"
      >
        {user ? "Back to dashboard" : "Focus Portal"}
      </Link>

      <header className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          Free to focus. Pro when you want more.
        </h1>
        <p className="text-lg text-muted">
          Pay once at the launch price and keep Pro.
        </p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        <section className={`${card} flex flex-col gap-5`}>
          <div>
            <h2 className="text-lg font-semibold">Free</h2>
            <p className="text-3xl font-bold">₹0</p>
          </div>
          <FeatureList features={FREE_FEATURES} />
        </section>

        <section className={`${card} flex flex-col gap-5 border-accent`}>
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              Launch pass <ProBadge />
            </h2>
            <p className="text-3xl font-bold">
              {PRO_PRICE_LABEL}{" "}
              <span className="text-base font-medium text-muted">once</span>
            </p>
          </div>
          <FeatureList features={PRO_FEATURES} />
          <div className="mt-auto flex flex-col">
            {user ? (
              <PricingCheckout isPro={profile?.data?.is_pro === true} />
            ) : (
              <Link
                href="/login?mode=signup&next=/pricing"
                className={primaryButton}
              >
                Sign Up to Get Pro
              </Link>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
