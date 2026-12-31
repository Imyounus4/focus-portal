import type { Metadata } from "next";
import { CatPreview } from "./cat-preview";

export const metadata: Metadata = {
  title: "Cat Preview",
  robots: { index: false },
};

/** Not linked from the app. For trying every mood in both graphics modes. */
export default function CatPreviewPage() {
  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-5 pt-6 pb-12">
      <div>
        <h1 className="text-3xl font-bold">Cozy Cat House</h1>
        <p className="text-muted">
          Sample people and times. Nothing here is saved.
        </p>
      </div>
      <CatPreview />
    </main>
  );
}
