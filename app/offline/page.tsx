import type { Metadata } from "next";
import { SoloTimer } from "@/components/SoloTimer";
import { OfflineNotice } from "./offline-notice";

export const metadata: Metadata = {
  title: "Offline",
  robots: { index: false },
};

/** Saved on the device by public/sw.js, and shown when there is no internet. */
export default function OfflinePage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-5 pt-6 pb-12">
      <SoloTimer user={null} isOffline>
        <OfflineNotice />
      </SoloTimer>
    </main>
  );
}
