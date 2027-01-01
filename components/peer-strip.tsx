import type { CatMood } from "@/lib/cat-mood";
import type { CatLook } from "@/lib/cats";
import type { SessionStatus } from "@/types/database";
import { expressionFor } from "./cat/cat-body";
import { CatHead } from "./cat/cat-head";
import { card } from "./styles";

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

function Peer({ peer }: { peer: StripPeer }) {
  return (
    <li className="flex w-19 shrink-0 flex-col items-center text-center">
      <span
        className={`relative flex size-16 items-center justify-center rounded-full bg-stage ${peer.status === "stopped" ? "opacity-50 grayscale" : ""}`}
      >
        <svg viewBox="-56 -62 112 108" aria-hidden="true" className="h-13">
          <CatHead look={peer.look} expression={expressionFor(peer.mood)} />
        </svg>
        {peer.status === "running" && (
          <span className="pointer-events-none absolute -inset-1 rounded-full border-[3px] border-accent" />
        )}
      </span>
      <span className="mt-2 w-full truncate text-sm font-bold">
        {peer.name}
      </span>
      <span className="text-xs text-muted">{STATUS_LABELS[peer.status]}</span>
    </li>
  );
}

/** Everyone in the room at a glance. Scrolls sideways when there are many. */
export function PeerStrip({ peers }: { peers: StripPeer[] }) {
  return (
    <section aria-label="Who's here" className={`${card} px-0! py-4!`}>
      <ul className="flex justify-center-safe gap-1 overflow-x-auto px-3 pt-1.5">
        {peers.map((peer) => (
          <Peer key={peer.id} peer={peer} />
        ))}
      </ul>
    </section>
  );
}
