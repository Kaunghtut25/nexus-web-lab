"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";

/**
 * AiPromptBar — the Neural OS hero signature (Phase 2).
 *
 * A compact one-line terminal prompt that streams what clients ask Nexus to
 * build: type → hold → erase → next prompt, with a live caret. It sits right
 * above the H1 inside HeroMarquee and reuses the NEURAL OS layer classes
 * (.ai-caret) for one consistent instrument voice.
 *
 * Discipline (matches AIShowcase / HeroMarquee / CountUp in this repo):
 * - SSR renders prompt[0] FULLY → no empty flash, no layout shift.
 * - prefers-reduced-motion: the loop never starts; prompt[0] stays static.
 * - The animated span is aria-hidden — typewriter output is hostile to screen
 *   readers — an sr-only line carries the meaning instead.
 * - One scheduled timeout at a time; cancelled flag kills the chain on unmount.
 */

const PROMPTS = [
  "build me a website that sells 24/7",
  "automate customer support with AI",
  "turn my idea into a web app",
  "add an AI chatbot to my store",
  "design a brand that feels premium",
];

const TYPE_MS = 55;   // per-char cadence (streaming feel)
const HOLD_MS = 2400; // full prompt on screen before erasing
const ERASE_MS = 26;  // faster backspace
const GAP_MS = 420;   // breath between prompts

export default function AiPromptBar({ className = "" }: { className?: string }) {
  const [idx, setIdx] = useState(0);
  const [pos, setPos] = useState(PROMPTS[0].length);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const at = (fn: () => void, ms: number) => {
      timer = setTimeout(() => { if (!cancelled) fn(); }, ms);
    };
    const typeCycle = (i: number, p: number) => {
      if (p < PROMPTS[i].length) {
        setIdx(i); setPos(p + 1);
        at(() => typeCycle(i, p + 1), TYPE_MS);
      } else {
        at(() => eraseCycle(i, p), HOLD_MS);
      }
    };
    const eraseCycle = (i: number, p: number) => {
      if (p > 0) {
        setIdx(i); setPos(p - 1);
        at(() => eraseCycle(i, p - 1), ERASE_MS);
      } else {
        at(() => typeCycle((i + 1) % PROMPTS.length, 0), GAP_MS);
      }
    };
    // Hold the SSR-rendered first prompt briefly, then loop forever.
    at(() => eraseCycle(0, PROMPTS[0].length), HOLD_MS);
    return () => { cancelled = true; clearTimeout(timer); };
  }, []);

  const full = PROMPTS[idx];

  return (
    <div className={`hero-prompt ${className}`}>
      <div className="hero-prompt-inner">
        <Sparkles size={14} className="hero-prompt-icon shrink-0" aria-hidden="true" />
        <span className="hero-prompt-cmd shrink-0">nexus</span>
        <span className="hero-prompt-sep shrink-0">~</span>
        <span className="hero-prompt-text" aria-hidden="true">
          {full.slice(0, pos)}
          <span className="ai-caret" />
        </span>
        <span className="hero-prompt-badge shrink-0">AI</span>
      </div>
      <span className="sr-only">
        Ask Nexus AI: websites that sell 24/7, AI customer-support automation,
        custom web apps, AI chatbots, premium brand design.
      </span>
    </div>
  );
}
