"use client";

import { useSyncExternalStore } from "react";
import { isChristmasSeason } from "@/features/marketing/season";

const subscribe = () => () => {};

function useChristmasSeason() {
  return useSyncExternalStore(subscribe, () => isChristmasSeason(new Date()), () => false);
}

export function SantaHat() {
  return useChristmasSeason() ? <Hat /> : null;
}

export function FooterSnowman() {
  return useChristmasSeason() ? <Snowman /> : null;
}

const outline = "stroke-input-border/60 dark:stroke-none";

function HatShape() {
  return (
    <>
      <path d="M3 13C5 8 8 2 12.5 1.2C17.5 .5 21.5 4 23 9L20 9.5C18.5 7.5 17 6.5 15.5 6.3C17.5 8.5 18.6 10.8 19 13Z" className="fill-red-600" />
      <g className={`fill-white stroke-[0.6] ${outline}`}>
        <circle cx="22" cy="10.4" r="2.4" />
        <rect x="1" y="12" width="20" height="4.6" rx="2.3" />
      </g>
    </>
  );
}

export function Hat() {
  return (
    <svg viewBox="0 0 26 18" className="absolute -top-[15px] -left-0.5 h-[18px] w-[26px] motion-safe:animate-row-in" aria-hidden="true" focusable="false">
      <HatShape />
    </svg>
  );
}

// Positioned against the footer wordmark: he stands on the two o's, whose tops are 62% up its box.
export function Snowman() {
  return (
    <svg viewBox="0 0 140 124" className="pointer-events-none absolute bottom-[61%] left-[76.9%] h-auto w-[max(62px,11%)] -translate-x-1/2 overflow-visible motion-safe:animate-row-in print:hidden" aria-hidden="true" focusable="false">
      <path d="M44 82L17 63M27 70L21 56M25 69L13 72M96 82L123 60M113 68L118 54M115 66L127 69" className="fill-none stroke-[#8b6248] stroke-[3]" strokeLinecap="round" />
      <g className={`fill-white dark:fill-[#e6e5e0] ${outline}`}>
        <ellipse cx="70" cy="88" rx="31" ry="27" />
        <path d="M8 121C16 112 34 109 50 110C60 107 82 107 90 110C106 109 124 112 132 121C122 124 114 121 100 123C86 126 54 126 40 123C26 121 18 124 8 121Z" />
        <circle cx="70" cy="46" r="20" />
      </g>
      <path d="M80 66L91 87L81 91L73 70Z" className="fill-accent-hover" />
      <path d="M51 56Q70 69 89 56L91 64Q70 78 49 64Z" className="fill-accent" />
      <g className="fill-[#1c1d20]">
        <circle cx="62" cy="43" r="2.4" />
        <circle cx="77" cy="43" r="2.4" />
        <circle cx="68" cy="84" r="2.4" />
        <circle cx="68" cy="97" r="2.4" />
      </g>
      <g className="fill-red-400/45">
        <circle cx="57" cy="50" r="3.2" />
        <circle cx="83" cy="50" r="3.2" />
      </g>
      <path d="M63 53Q69 59 76 54" className="fill-none stroke-[#1c1d20] stroke-[1.8]" strokeLinecap="round" />
      <path d="M69 45.5L87 49.5Q88 50.5 86.5 50.8L69 51Q66.5 48 69 45.5Z" className="fill-orange-500" />
      <g transform="translate(50 9) rotate(-7) scale(1.75)">
        <HatShape />
      </g>
    </svg>
  );
}
