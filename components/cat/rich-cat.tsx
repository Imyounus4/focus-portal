"use client";

import { useRef } from "react";
import { useCatStateMachine } from "@/hooks/use-cat-state-machine";
import type { CatFrame, CatInputs } from "@/lib/cat-rig";
import type { CatLook } from "@/lib/cats";
import { Accessory } from "./cat-head";
import { COAT_COLORS } from "./coats";

const round = {
  strokeLinecap: "round",
  strokeLinejoin: "round",
  fill: "none",
} as const;

/** The parts the rig moves, found by their data-bone attribute. */
type Bone =
  | "root"
  | "shadow"
  | "torso"
  | "tailBack"
  | "tailFront"
  | "tailTip"
  | "body"
  | "rim"
  | "curledMarks"
  | "sittingMarks"
  | "paw"
  | "yarn"
  | "head"
  | "earLeft"
  | "earRight"
  | "eyeLeft"
  | "eyeRight"
  | "eyesShut"
  | "eyesSquint"
  | "brows"
  | "tear"
  | "smile"
  | "frown"
  | "headRim";
type Bones = Partial<Record<Bone, SVGElement>>;

function findBones(cat: SVGElement): Bones {
  const parts = cat.querySelectorAll<SVGElement>("[data-bone]");
  return Object.fromEntries(
    [...parts].map((part) => [part.dataset.bone, part]),
  );
}

function pose(bones: Bones, frame: CatFrame) {
  const set = (bone: Bone, attribute: string, value: string | number) =>
    bones[bone]?.setAttribute(attribute, String(value));
  const show = (bone: Bone, amount: number) =>
    set(bone, "opacity", Math.min(1, Math.max(0, amount)).toFixed(3));
  const f = (value: number) => value.toFixed(2);

  set("root", "transform", `translate(0 ${f(frame.y)})`);
  show("root", 1);
  set(
    "shadow",
    "transform",
    `translate(0 1) scale(${f((0.68 + frame.curl * 0.34) * (1 + frame.y / 60))} 1)`,
  );
  show("shadow", 0.2);
  set("torso", "transform", `scale(1 ${frame.breathScale.toFixed(4)})`);

  set("body", "d", frame.body);
  set("rim", "d", frame.body);
  set("tailBack", "d", frame.tail);
  set("tailFront", "d", frame.tail);
  set("tailTip", "d", frame.tailTip);
  // The tail goes from behind the body to in front of it.
  const wrapped = (frame.curl - 0.55) * 4;
  show("tailFront", wrapped);
  show("tailTip", wrapped);
  show("curledMarks", (frame.curl - 0.6) * 2.5);
  show("sittingMarks", 1 - frame.curl * 2.5);
  set(
    "paw",
    "transform",
    `translate(${f(frame.play * 12)} ${f(-frame.play * 16 - Math.max(0, frame.bat) * 12)})`,
  );
  set(
    "yarn",
    "transform",
    `translate(${f(74 + frame.bat * 7)} -18) rotate(${f(frame.bat * 40)}) scale(${f(Math.max(0.01, frame.play))})`,
  );
  show("yarn", frame.play);

  set(
    "head",
    "transform",
    `translate(${f(frame.headX)} ${f(frame.headY)}) rotate(${f(frame.headTilt)})`,
  );
  set("earLeft", "transform", `scale(-1 1) rotate(${f(frame.ear)} 24 -22)`);
  set("earRight", "transform", `rotate(${f(frame.ear)} 24 -22)`);
  const lid = Math.max(0.02, frame.eyesOpen).toFixed(3);
  const drop = f(frame.tear * 2);
  set("eyeLeft", "transform", `translate(-19 ${drop}) scale(1 ${lid})`);
  set("eyeRight", "transform", `translate(19 ${drop}) scale(1 ${lid})`);
  show("eyeLeft", frame.eyesOpen * 5);
  show("eyeRight", frame.eyesOpen * 5);
  show("eyesShut", (1 - frame.squint) * (1 - frame.eyesOpen * 4));
  show("eyesSquint", frame.squint);
  show("brows", frame.brow);
  show("tear", frame.tear);
  show("smile", 1 - frame.frown * 2);
  show("frown", frame.frown * 2 - 1);
  show("rim", frame.lamp * 0.8);
  show("headRim", frame.lamp * 0.8);
}

type RichCatProps = CatInputs & {
  look: CatLook;
  isVisible: boolean;
  /** Lets the room's lamp flicker in step with the light on the cat. */
  onLamp: (brightness: number) => void;
};

/** The cat as jointed parts, moved by the state machine. Stands on (0, 0). */
export function RichCat({ look, isVisible, onLamp, ...inputs }: RichCatProps) {
  const catRef = useRef<SVGGElement>(null);
  const bones = useRef<Bones | null>(null);
  const { fur, dark, belly, line, eye, whisker, patches } =
    COAT_COLORS[look.coat];

  useCatStateMachine({
    ...inputs,
    isVisible,
    onFrame(frame) {
      if (!catRef.current) return;
      bones.current ??= findBones(catRef.current);
      pose(bones.current, frame);
      onLamp(frame.lamp);
    },
  });

  return (
    <g ref={catRef}>
      <ellipse data-bone="shadow" rx="98" ry="8" opacity="0" />
      {/* Hidden until the first frame has put everything in place. */}
      <g data-bone="root" opacity="0">
        <g data-bone="torso">
          <path
            data-bone="tailBack"
            stroke={dark}
            strokeWidth="18"
            {...round}
          />
          <path data-bone="body" fill={fur} />
          <g data-bone="sittingMarks">
            {patches ? (
              <path
                d="M20-92C44-76 52-40 47-14 34-20 24-50 20-92Z"
                fill={patches[1]}
              />
            ) : (
              <path
                d="M42-58L30-54M46-40L33-37M-42-58L-30-54M-46-40L-33-37"
                stroke={dark}
                strokeWidth="6"
                {...round}
              />
            )}
            <path
              d="M-20-84C-28-50-22-14 0-10 22-14 28-50 20-84Z"
              fill={belly}
            />
            <g>
              <ellipse cx="-19" cy="-5" rx="18" ry="9" fill={belly} />
              <path
                d="M-23-4V0M-15-4V0"
                stroke={dark}
                strokeWidth="2"
                {...round}
              />
            </g>
            <g data-bone="paw">
              <ellipse cx="19" cy="-5" rx="18" ry="9" fill={belly} />
              <path
                d="M15-4V0M23-4V0"
                stroke={dark}
                strokeWidth="2"
                {...round}
              />
            </g>
          </g>
          <g data-bone="curledMarks">
            {patches ? (
              <>
                <path
                  d="M20-102C62-98 92-78 101-48 78-40 48-54 34-72 26-82 20-92 20-102Z"
                  fill={patches[1]}
                />
                <path
                  d="M-30-92C-14-100 4-103 12-102 14-86 2-72-14-72-24-74-30-84-30-92Z"
                  fill={patches[0]}
                />
              </>
            ) : (
              <path
                d="M26-98Q34-84 32-70M50-92Q58-78 55-64M73-80Q79-68 76-56"
                stroke={dark}
                strokeWidth="7"
                {...round}
              />
            )}
          </g>
          <path
            data-bone="rim"
            stroke="url(#house-rim)"
            strokeWidth="3.5"
            {...round}
          />
          <path
            data-bone="tailFront"
            stroke={dark}
            strokeWidth="21"
            {...round}
          />
          <path
            data-bone="tailTip"
            stroke={belly}
            strokeWidth="21"
            {...round}
          />
        </g>

        <g data-bone="yarn">
          <circle r="19" fill="#e5567d" />
          <path
            d="M-15-10Q0-20 15-8M-18 0Q0-12 18 4M-15 11Q2-2 15 12M-8-17Q-15 0-4 18"
            stroke="#ffb3c8"
            strokeWidth="2.5"
            {...round}
          />
        </g>

        <g data-bone="head">
          {(["earLeft", "earRight"] as const).map((ear) => (
            <g key={ear} data-bone={ear}>
              <path
                d="M38-14C42-34 40-50 36-54 28-50 16-38 10-30Z"
                fill={fur}
              />
              <path
                d="M33-24C35-36 34-42 33-44 28-40 22-34 18-30Z"
                fill="#f7b0a4"
              />
            </g>
          ))}
          <ellipse rx="43" ry="35" fill={fur} />
          {patches ? (
            <>
              <path
                d="M4-35C26-36 43-20 43 0 34 6 18 0 12-12 8-20 4-26 4-35Z"
                fill={patches[1]}
              />
              <path
                d="M-8-34C-28-32-42-18-43-2-34 0-22-6-16-16-12-22-8-28-8-34Z"
                fill={patches[0]}
              />
            </>
          ) : (
            <path
              d="M0-31V-20M-10-29L-8-20M10-29L8-20"
              stroke={dark}
              strokeWidth="4"
              {...round}
            />
          )}
          <path
            data-bone="headRim"
            d="M14-33C34-28 43-14 43 0S34 28 14 33"
            stroke="url(#house-rim)"
            strokeWidth="3"
            {...round}
          />
          <ellipse cy="13" rx="19" ry="13" fill={belly} />
          {(["eyeLeft", "eyeRight"] as const).map((name) => (
            <g key={name} data-bone={name}>
              <ellipse rx="9.5" ry="11" fill={eye} />
              <ellipse cy="1" rx="5.5" ry="8" fill="#191320" />
              <circle cx="-2" cy="-3" r="2.4" fill="#fff" />
            </g>
          ))}
          <g stroke={line} {...round}>
            <path
              data-bone="eyesShut"
              d="M-27 1Q-19 9-11 1M11 1Q19 9 27 1"
              strokeWidth="3.4"
            />
            <path
              data-bone="eyesSquint"
              d="M-27 4Q-19-7-11 4M11 4Q19-7 27 4"
              strokeWidth="3.4"
            />
            <path
              data-bone="brows"
              d="M-31-12L-14-19M31-12L14-19"
              strokeWidth="3"
            />
            <path
              data-bone="smile"
              d="M0 12V15Q-5 20-9 16M0 15Q5 20 9 16"
              strokeWidth="2.4"
            />
            <path data-bone="frown" d="M-6 21Q0 15 6 21" strokeWidth="2.4" />
          </g>
          <path d="M-4.5 7H4.5L0 12Z" fill="#e5798a" />
          <path
            data-bone="tear"
            d="M27 14C32 21 32 28 27 28S22 21 27 14Z"
            fill="#8fd0f5"
            stroke="#fff"
          />
          <g fill="#f08c96" opacity=".5">
            <ellipse cx="-29" cy="12" rx="6" ry="3.6" />
            <ellipse cx="29" cy="12" rx="6" ry="3.6" />
          </g>
          <path
            d="M-34 8L-52 4M-34 14L-51 16M34 8L52 4M34 14L51 16"
            stroke={whisker}
            strokeWidth="1.6"
            {...round}
          />
          <Accessory kind={look.accessory} />
        </g>
      </g>
    </g>
  );
}
