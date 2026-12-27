"use client";
import { useEffect, useRef, useState } from "react";
import { answer, QUESTIONS, questionsFor, type AskContext, type QuestionId } from "@/lib/ask";
import { track } from "@/lib/analytics";
import { Sheet } from "./Sheet";
import { BrandMark } from "./BrandMark";

type Turn = { q: QuestionId; a: string };

const ICONS: Record<QuestionId, string> = {
  leave: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  home: "M4 11l8-7 8 7M6 10v10h12V10M10 20v-5h4v5",
  wear: "M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z",
  umbrella: "M12 3a9 9 0 0 1 9 9H3a9 9 0 0 1 9-9zM12 12v6a2 2 0 0 0 4 0",
  ahead: "M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",
  tomorrow: "M3 18h18M7 18a5 5 0 0 1 10 0M12 5v4M5 11l2 2M19 11l-2 2",
  air: "M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h8",
  activity: "M13 4.5a1.5 1.5 0 1 0 0-.01M11 21l2-6-2-3 1-4 3 3h3M9 12l1-4-3 2-1 3M13 15l2 6",
};

export const AskIcon = ({ d, size = 20 }: { d: string; size?: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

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
  const [turns, setTurns] = useState<Turn[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const context = { ...ctx, now };
  const asked = turns[turns.length - 1]?.q;
  const options = questionsFor(context).filter((q) => q !== asked);
  const name = ctx.prefs.name.trim();

  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turns.length]);

  const ask = (q: QuestionId) => {
    track("question_asked", { ids: q });
    setTurns((x) => [...x, { q, a: answer(q, context) }]);
  };
  const choice = (q: QuestionId) => (
    <button key={q} type="button" className="ask__choice" onClick={() => ask(q)}>
      <AskIcon d={ICONS[q]} />
      <span>{QUESTIONS[q]}</span>
    </button>
  );

  return (
    <Sheet title="Ask Forecasto" onClose={onClose} full>
      <div className="ask">
        <div className="ask__log" aria-live="polite">
          {!turns.length && (
            <div className="ask__hello">
              <BrandMark size={52} />
              <h3>{name ? `What can I check for you, ${name}?` : "What can I check for you?"}</h3>
              <p>Answers come from the current forecast.</p>
            </div>
          )}
          {turns.map((t, i) => (
            <div key={i} className="ask__turn">
              <p className="ask__q">{QUESTIONS[t.q]}</p>
              <div className="ask__reply">
                <BrandMark size={28} />
                <p className="ask__a">{t.a}</p>
              </div>
            </div>
          ))}
          <div ref={end} />
        </div>
        {turns.length ? (
          <div className="ask__dock" role="group" aria-label="Ask something else">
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
