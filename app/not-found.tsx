import Link from "next/link";
import { CatFigure } from "@/components/cat/cat-body";
import { primaryButton } from "@/components/styles";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-5 px-5 py-12">
      <CatFigure
        look={{ coat: "silver", accessory: "none" }}
        mood="worried"
        className="h-40 self-center"
      />
      <h1 className="text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="text-muted">
        This room or page doesn&apos;t exist, or you don&apos;t have access.
      </p>
      <Link href="/dashboard" className={primaryButton}>
        Go to Dashboard
      </Link>
    </main>
  );
}
