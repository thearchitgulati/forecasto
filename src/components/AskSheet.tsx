"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { answer, dayAfter, labelFor, questionsFor, startingDay, type AskContext, type Day, type QuestionId } from "@/lib/ask";
import { track } from "@/lib/analytics";
import { Sheet } from "./Sheet";
import { BrandMark } from "./BrandMark";

type Turn = { q: string; a: string };

const ICONS: Record<QuestionId, string> = {
  leave: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  home: "M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5",
  wear: "M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z",
  umbrella: "M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v6a2 2 0 0 0 4 0",
  ahead: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  today: "M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5",
  tomorrow: "M3 18h18M7 18a5 5 0 0 1 10 0M12 5v4M5 11l2 2M19 11l-2 2",
  air: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8",
  activity: "M13 4.5a1.5 1.5 0 1 0 0-.01M11 21l2-6-2-3 1-4 3 3h3M9 12l1-4-3 2-1 3M13 15l2 6",
};

export const AskIcon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const THINK_MS = 700;
const TYPE_MS = 22;

/** An answer that pauses to think, then types itself out. Hidden from screen readers, which get it whole. */
function Reply({ text, onGrow }: { text: string; onGrow: () => void }) {
  // -1 is thinking; otherwise the number of letters typed so far.
  const [typed, setTyped] = useState(() => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? text.length : -1));

  useEffect(() => {
    onGrow();
    if (typed >= text.length) return;
    const id = setTimeout(() => setTyped((n) => (n < 0 ? 0 : n + 2)), typed < 0 ? THINK_MS : TYPE_MS);
    return () => clearTimeout(id);
  }, [typed, text, onGrow]);

  return (
    <div className="ask__reply" aria-hidden="true">
      <BrandMark size={28} />
      {typed < 0 ? (
        <p className="ask__a ask__dots">
          <i />
          <i />
          <i />
        </p>
      ) : (
        <p className={typed < text.length ? "ask__a ask__a--typing" : "ask__a"}>{text.slice(0, typed)}</p>
      )}
    </div>
  );
}

/** The floating way in, from anywhere on the home screen. */
export function AskButton({ onOpen }: { onOpen: () => void }) {
  return (
    <button className="ask-fab" onClick={onOpen}>
      <AskIcon d="M4 5h16v11H10l-5 4v-4H4zM8.5 10.5h.01M12 10.5h.01M15.5 10.5h.01" size={22} />
      Ask
      <span className="sr-only"> Forecasto</span>
    </button>
  );
}

/** Tap a question, get an answer from the live forecast. No typing. */
export function AskSheet({ ctx, onClose }: { ctx: Omit<AskContext, "now">; onClose: () => void }) {
  const [now] = useState(() => Date.now());
  const context = { ...ctx, now };
  const [turns, setTurns] = useState<Turn[]>([]);
  const [day, setDay] = useState<Day>(() => startingDay(context));
  const end = useRef<HTMLDivElement>(null);
  const options = questionsFor(context, day, turns.map((t) => t.q));
  const name = ctx.prefs.name.trim();

  // Keeps the newest line in view while it appears.
  const follow = useCallback(() => end.current?.scrollIntoView({ block: "end" }), []);
  useEffect(() => {
    if (turns.length) follow();
  }, [turns.length, follow]);

  const ask = (q: QuestionId) => {
    track("question_asked", { ids: q });
    const next = dayAfter(q, day);
    setDay(next);
    setTurns((x) => [...x, { q: labelFor(q, next), a: answer(q, context, next) }]);
  };
  const choice = (q: QuestionId) => (
    <button key={q} type="button" className="ask__choice" onClick={() => ask(q)}>
      <AskIcon d={ICONS[q]} />
      <span>{labelFor(q, day)}</span>
    </button>
  );

  return (
    <Sheet title="Ask Forecasto" onClose={onClose} full>
      <div className="ask">
        <div className="ask__log">
          {!turns.length && (
            <div className="ask__hello">
              <BrandMark size={52} />
              <h3>{name ? `What can I check for you, ${name}?` : "What can I check for you?"}</h3>
              <p>Answers come from the current forecast.</p>
            </div>
          )}
          {turns.map((t, i) => (
            <div key={i} className="ask__turn">
              <p className="ask__q">{t.q}</p>
              <Reply text={t.a} onGrow={follow} />
            </div>
          ))}
          <p className="sr-only" aria-live="polite">{turns[turns.length - 1]?.a}</p>
          <div ref={end} className={turns.length ? "ask__end" : undefined} />
        </div>
        {turns.length ? (
          // Remounted per question, so the row starts from the first suggestion again.
          <div key={turns.length} className="ask__dock" role="group" aria-label="Ask something else">
            {options.map(choice)}
          </div>
        ) : (
          <div className="ask__grid" role="group" aria-label="Questions">
            {options.map(choice)}
          </div>
        )}
      </div>
    </Sheet>
  );
}
