"use client";

import { lazy, Suspense } from "react";
import { useGraphicsMode } from "@/hooks/use-graphics-mode";
import type { CatMood } from "@/lib/cat-mood";
import type { CatLook } from "@/lib/cats";
import type { SessionStatus } from "@/types/database";
import { expressionFor } from "./cat/cat-body";
import { CatHead } from "./cat/cat-head";
import { card } from "./styles";

const RichPeers = lazy(() => import("./rich-peers"));

export type StripPeer = {
  id: string;
  name: string;
  status: SessionStatus;
  look: CatLook;
  mood: CatMood;
};

const STATUS_LABELS: Record<SessionStatus, string> = {
  running: "Studying",
  paused: "On a break",
  stopped: "Away",
};

export const peerItem = "flex w-19 shrink-0 flex-col items-center text-center";
export const peerFace =
  "flex size-16 items-center justify-center rounded-full bg-line/40";
export const peerRing =
  "pointer-events-none absolute -inset-1 rounded-full border-[3px] border-accent";

export function PeerFace({ peer }: { peer: StripPeer }) {
  return (
    <svg viewBox="-56 -62 112 108" aria-hidden="true" className="h-13">
      <CatHead look={peer.look} expression={expressionFor(peer.mood)} />
    </svg>
  );
}

export function PeerLabel({ peer }: { peer: StripPeer }) {
  return (
    <>
      <span className="mt-2 w-full truncate text-sm font-bold">
        {peer.name}
      </span>
      <span className="text-xs text-muted">{STATUS_LABELS[peer.status]}</span>
    </>
  );
}

function SimplePeers({ peers }: { peers: StripPeer[] }) {
  return peers.map((peer) => (
    <li key={peer.id} className={peerItem}>
      <span
        className={`relative ${peer.status === "stopped" ? "opacity-50 grayscale" : ""}`}
      >
        <span className={peerFace}>
          <PeerFace peer={peer} />
        </span>
        {peer.status === "running" && <span className={peerRing} />}
      </span>
      <PeerLabel peer={peer} />
    </li>
  ));
}

/** Everyone in the room at a glance. Scrolls sideways when there are many. */
export function PeerStrip({ peers }: { peers: StripPeer[] }) {
  const { mode } = useGraphicsMode();
  const simple = <SimplePeers peers={peers} />;
  return (
    <section aria-label="Who's here" className={`${card} px-0! py-4!`}>
      <ul className="flex justify-center-safe gap-1 overflow-x-auto px-3 pt-1.5">
        {mode === "rich" ? (
          <Suspense fallback={simple}>
            <RichPeers peers={peers} />
          </Suspense>
        ) : (
          simple
        )}
      </ul>
    </section>
  );
}
