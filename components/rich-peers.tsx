"use client";

import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  m,
  MotionConfig,
} from "motion/react";
import {
  PeerFace,
  peerFace,
  peerItem,
  PeerLabel,
  peerRing,
  type StripPeer,
} from "./peer-strip";

const SPRING = { type: "spring", stiffness: 320, damping: 14 } as const;

/** Rich mode's peer strip: springy rings, small bounces and soft dimming. */
export default function RichPeers({ peers }: { peers: StripPeer[] }) {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="never">
        {peers.map((peer, i) => {
          const isStudying = peer.status === "running";
          const isAway = peer.status === "stopped";
          return (
            <li key={peer.id} className={peerItem}>
              <m.span
                className="relative"
                initial={false}
                animate={{
                  opacity: isAway ? 0.5 : 1,
                  filter: isAway ? "grayscale(1)" : "grayscale(0)",
                }}
                transition={{ duration: 0.6 }}
              >
                <m.span
                  className={peerFace}
                  animate={isStudying ? { y: [0, -4, 0] } : { y: 0 }}
                  transition={
                    isStudying
                      ? {
                          duration: 0.5,
                          repeat: Infinity,
                          repeatDelay: 2.6,
                          // Not all at once.
                          delay: i * 0.35,
                        }
                      : SPRING
                  }
                >
                  <PeerFace peer={peer} />
                </m.span>
                <AnimatePresence initial={false}>
                  {isStudying && (
                    <m.span
                      key="ring"
                      className={peerRing}
                      initial={{ scale: 0.6, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      exit={{ scale: 1.25, opacity: 0 }}
                      transition={SPRING}
                    >
                      <m.span
                        className="absolute -inset-[3px] rounded-full border-2 border-accent"
                        initial={{ opacity: 0 }}
                        animate={{ scale: [1, 1.16], opacity: [0.6, 0] }}
                        transition={{
                          duration: 1.8,
                          repeat: Infinity,
                          repeatDelay: 1.3,
                          delay: i * 0.35,
                          ease: "easeOut",
                        }}
                      />
                    </m.span>
                  )}
                </AnimatePresence>
              </m.span>
              <PeerLabel peer={peer} />
            </li>
          );
        })}
      </MotionConfig>
    </LazyMotion>
  );
}
