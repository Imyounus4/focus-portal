"use client";

import { CatFigure } from "@/components/cat/cat-body";
import { primaryButton } from "@/components/styles";

export default function ErrorPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-5 px-5 py-12">
      <CatFigure
        look={{ coat: "ginger", accessory: "bell" }}
        pose="sad"
        className="h-40 self-center"
      />
      <h1 className="text-3xl font-bold tracking-tight">
        Something went wrong
      </h1>
      <p className="text-muted">Check your connection and try again.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className={primaryButton}
      >
        Reload
      </button>
    </main>
  );
}
