"use client";

/**
 * AIShowcase — "Neural OS" AI Advance home section.
 *
 * An auto-playing AI agent demo: a terminal panel where a visitor question
 * streams in, the agent "thinks" (three dots), then streams an answer —
 * cycling through real Nexus scenarios. Beside it, the agent workflow
 * (Prompt → Plan → Build → Launch) with a live 24/7 signal badge.
 *
 * New file (not merged into HomeClient): self-contained client-side state
 * machine + its own animation budget; imported once by HomeClient.
 *
 * Discipline (matches HeroMarquee/CountUp patterns in this repo):
 * - Starts only when scrolled into view (IntersectionObserver).
 * - Pauses while the tab is hidden; resumes via a visibility tick so the
 *   state machine never deadlocks between phase transitions.
 * - prefers-reduced-motion: renders the full first scenario statically,
 *   no timers, no typing, no rotation.
 * - Reuses existing design-system classes: terminal-panel, ai-dots, ai-caret,
 *   signal-dot, flow-rail, scroll-reveal, glass-light, holo-border.
 */

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Sparkles, Bot, Brain, Zap, ArrowRight, MessageSquare, Cpu } from "lucide-react";

interface Scenario {
  q: string;
  a: string;
  tag: string;
}

const SCENARIOS: Scenario[] = [
  {
    q: "Can you build an online store with KBZPay?",
    a: "Yes — Next.js storefront, KBZPay + Wave checkout, admin dashboard and auto-invoice emails. Delivery in 2-3 weeks.",
    tag: "E-COMMERCE",
  },
  {
    q: "I need a chatbot that answers in Burmese.",
    a: "Done — an agent trained on your business data, replying in မြန်မာ 24/7, with leads sent straight to your Viber.",
    tag: "AI AGENT",
  },
  {
    q: "Our booking takes too many phone calls.",
    a: "I'll automate it — online booking, SMS confirmations, Google Calendar sync and a no-show reminder bot.",
    tag: "AUTOMATION",
  },
];

type Phase = "idle" | "typing-q" | "thinking" | "typing-a" | "hold";

const WORKFLOW = [
  { icon: MessageSquare, title: "Prompt", desc: "Tell us what your business needs — in plain words." },
  { icon: Brain, title: "Plan", desc: "The agent maps features, data and integrations with you." },
  { icon: Cpu, title: "Build", desc: "Next.js + AI, shipped fast with clean, type-safe code." },
  { icon: Zap, title: "Launch", desc: "Deployed on Vercel — fast, secure and always on." },
];

export default function AIShowcase() {
  const [phase, setPhase] = useState<Phase>("idle");
  const [scenario, setScenario] = useState(0);
  const [typed, setTyped] = useState("");
  // Bumped by a visibilitychange listener so the driver effect re-runs (and
  // resumes) when the visitor comes back to the tab. Without it the machine
  // stalls in its current phase forever after a hide → show cycle.
  const [visibleTick, setVisibleTick] = useState(0);
  const sectionRef = useRef<HTMLElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const started = useRef(false);
  const reducedMotion = useRef(false);

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  // Bootstrap: detect reduced motion, observe scroll-in, and follow tab
  // visibility. All state changes happen inside async callbacks/events.
  useEffect(() => {
    reducedMotion.current =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion.current) {
      // Static presentation: "hold" renders the full first scenario with no
      // timers at all. Deferred one tick to keep the effect sync-free.
      const t = setTimeout(() => setPhase("hold"), 0);
      return () => clearTimeout(t);
    }
    const onVisibility = () => setVisibleTick((v) => v + 1);
    document.addEventListener("visibilitychange", onVisibility);
    const el = sectionRef.current;
    if (!el) return () => document.removeEventListener("visibilitychange", onVisibility);
    const obs = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting || started.current) return;
        started.current = true;
        setPhase("typing-q");
        obs.disconnect();
      },
      { threshold: 0.25 }
    );
    obs.observe(el);
    return () => {
      obs.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  // One driver for the whole state machine — a single scheduled timeout at
  // a time (per phase), so phases can never double up.
  useEffect(() => {
    if (reducedMotion.current) return; // static mode — nothing to drive
    if (phase === "idle" && !started.current) return;
    if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
    if (phase === "idle") return;
    const s = SCENARIOS[scenario];
    const later = (fn: () => void, ms: number) => {
      timers.current.push(setTimeout(fn, ms));
    };
    const streamText = (text: string, msPerChar: number, onDone: () => void) => {
      let i = 0;
      const step = () => {
        i += 1;
        setTyped(text.slice(0, i));
        if (i < text.length) later(step, msPerChar);
        else later(onDone, 350);
      };
      step();
    };

    if (phase === "typing-q") {
      streamText(s.q, 28, () => setPhase("thinking"));
    } else if (phase === "thinking") {
      later(() => {
        setTyped("");
        setPhase("typing-a");
      }, 1100);
    } else if (phase === "typing-a") {
      streamText(s.a, 16, () => setPhase("hold"));
    } else if (phase === "hold") {
      later(() => {
        setScenario((prev) => (prev + 1) % SCENARIOS.length);
        setTyped("");
        setPhase("typing-q");
      }, 5200);
    }
    return clearTimers;
  }, [phase, scenario, visibleTick]);

  const s = SCENARIOS[scenario];
  const showQ = phase !== "idle";
  const showAnswer = phase === "typing-a" || phase === "hold";

  return (
    <section ref={sectionRef} className="relative py-24 sm:py-32 overflow-hidden bg-[#050816] neural-grid">
      {/* Ambient orbs — static, same budget as other sections */}
      <div className="orb w-[420px] h-[420px] bg-cyan-400/10 top-[5%] left-[-120px]" />
      <div className="orb w-[380px] h-[380px] bg-violet-400/10 bottom-[10%] right-[-100px]" />
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6">
        <div className="text-center mb-14">
          <div className="inline-flex items-center gap-2 glass-light rounded-full px-4 py-1.5 mb-4 text-sm text-blue-600 font-semibold">
            <Sparkles size={14} /> Neural Engine
          </div>
          <h2 className="text-4xl sm:text-5xl font-extrabold text-navy mb-3 card-hover-title">
            AI That Works <span className="gradient-text">While You Sleep</span>
          </h2>
          <p className="text-slate-500 text-lg max-w-2xl mx-auto">
            Watch a Nexus agent answer a real client question — then see the workflow that ships it.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-10 lg:gap-14 items-start">
          {/* ═══ LIVE AGENT DEMO — auto-playing terminal ═══ */}
          <div className="scroll-reveal relative">
            <div className="terminal-panel p-5 sm:p-7">
              {/* Terminal header */}
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-white/10">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-[#FF5F57]" />
                  <span className="w-3 h-3 rounded-full bg-[#FEBC2E]" />
                  <span className="w-3 h-3 rounded-full bg-[#28C840]" />
                  <span className="ml-3 text-xs font-mono text-slate-400">nexus-agent — live demo</span>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono text-emerald-400">
                  <span className="signal-dot" /> ONLINE 24/7
                </div>
              </div>

              {/* Scenario tag */}
              <div className="inline-flex items-center gap-2 rounded-full bg-cyan-400/10 border border-cyan-400/25 px-3 py-1 mb-4 text-[11px] font-mono font-semibold text-cyan-300 tracking-widest">
                <Bot size={12} /> {s.tag}
              </div>

              {/* Conversation */}
              <div className="min-h-[240px] sm:min-h-[220px] flex flex-col gap-4">
                {showQ && (
                  <div className="msg-in flex justify-end">
                    <div className="user-chip max-w-[85%] px-4 py-3 text-sm text-white/95 leading-relaxed">
                      {phase === "typing-q" ? (
                        <>
                          {typed}
                          <span className="ai-caret" aria-hidden="true" />
                          <span className="sr-only">{s.q}</span>
                        </>
                      ) : (
                        s.q
                      )}
                    </div>
                  </div>
                )}
                {phase === "thinking" && (
                  <div className="msg-in flex items-center gap-3">
                    <div className="agent-chip px-4 py-3 flex items-center gap-3">
                      <span className="ai-dots" aria-label="Agent is thinking">
                        <span /><span /><span />
                      </span>
                      <span className="ai-shimmer-text text-xs font-mono">reasoning…</span>
                    </div>
                  </div>
                )}
                {showAnswer && (
                  <div className="msg-in flex items-start gap-3">
                    <div className="w-8 h-8 shrink-0 rounded-lg bg-gradient-to-br from-blue to-cyan flex items-center justify-center text-white shadow-lg shadow-blue/20">
                      <Bot size={16} />
                    </div>
                    <div className="agent-chip max-w-[85%] px-4 py-3 text-sm text-white/95 leading-relaxed">
                      {phase === "typing-a" ? (
                        <>
                          {typed}
                          <span className="ai-caret" aria-hidden="true" />
                          <span className="sr-only">{s.a}</span>
                        </>
                      ) : (
                        s.a
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Input mock */}
              <div className="mt-5 flex items-center gap-3 rounded-xl border border-white/12 bg-white/5 px-4 py-3">
                <span className="text-slate-400 text-sm flex-1">Ask the agent anything…</span>
                <span className="ai-dots" aria-hidden="true"><span /><span /><span /></span>
              </div>
            </div>

            <p className="text-center text-xs text-slate-500 mt-4 font-mono">
              demo replays 3 real client scenarios — the live agent is in the bottom-right corner
            </p>
          </div>

          {/* ═══ AGENT WORKFLOW — Prompt → Plan → Build → Launch ═══ */}
          <div className="scroll-reveal">
            <div className="glass-light rounded-3xl p-7 sm:p-9 holo-border relative">
              <div className="flex items-center justify-between mb-8">
                <h3 className="font-bold text-navy text-lg">How an AI project ships</h3>
                <span className="text-[11px] font-mono text-slate-400 flex items-center gap-2">
                  <span className="signal-dot" /> 4 STEPS
                </span>
              </div>
              <div className="relative">
                {/* Gradient rail behind the step nodes */}
                <div className="flow-rail absolute left-[23px] top-3 bottom-3" aria-hidden="true" />
                <div className="space-y-8">
                  {WORKFLOW.map((w, i) => (
                    <div key={w.title} className="flex items-start gap-5 relative">
                      <div
                        className={`relative z-10 w-12 h-12 shrink-0 rounded-xl flex items-center justify-center border ${
                          i === 0
                            ? "flow-node-active border-cyan-400/50 bg-[#081226] text-cyan-300"
                            : "border-white/12 bg-[#0B1220] text-slate-400"
                        }`}
                      >
                        <w.icon size={20} />
                      </div>
                      <div className="pt-1">
                        <div className="flex items-center gap-3">
                          <h4 className="font-bold text-navy">{w.title}</h4>
                          <span className="text-[10px] font-mono text-slate-500 tracking-widest">0{i + 1}</span>
                        </div>
                        <p className="text-sm text-slate-500 leading-relaxed mt-1">{w.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="mt-9 pt-7 border-t border-slate-200">
                <Link
                  href="/services/ai-chatbot"
                  className="inline-flex items-center gap-2 text-blue font-semibold hover:gap-3 transition-all min-h-[48px]"
                >
                  Explore AI Services <ArrowRight size={18} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
