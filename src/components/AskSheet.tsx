"use client";
import { useEffect, useRef, useState } from "react";
import { answer, QUESTIONS, questionsFor, type AskContext, type QuestionId } from "@/lib/ask";
import { track } from "@/lib/analytics";
import { Sheet } from "./Sheet";

type Turn = { q: QuestionId; a: string };

/** Tap a question, get an answer from the live forecast. No typing. */
export function AskSheet({ ctx, onClose }: { ctx: Omit<AskContext, "now">; onClose: () => void }) {
  const [now] = useState(() => Date.now());
  const [turns, setTurns] = useState<Turn[]>([]);
  const end = useRef<HTMLDivElement>(null);
  const context = { ...ctx, now };
  const asked = turns[turns.length - 1]?.q;
  const options = questionsFor(context).filter((q) => q !== asked);

  useEffect(() => {
    if (turns.length) end.current?.scrollIntoView({ block: "end", behavior: "smooth" });
  }, [turns.length]);

  return (
    <Sheet title="Ask Forecasto" onClose={onClose} full>
      <div className="ask">
        <p className="muted small">Tap a question. Answers come from the current forecast.</p>
        <div className="ask__log" aria-live="polite">
          {turns.map((t, i) => (
            <div key={i} className="ask__turn">
              <p className="ask__q">{QUESTIONS[t.q]}</p>
              <p className="ask__a">{t.a}</p>
            </div>
          ))}
        </div>
        <div className="chips" role="group" aria-label="Questions">
          {options.map((q) => (
            <button
              key={q}
              type="button"
              className="chip"
              onClick={() => {
                track("question_asked", { ids: q });
                setTurns((x) => [...x, { q, a: answer(q, context) }]);
              }}
            >
              {QUESTIONS[q]}
            </button>
          ))}
        </div>
        <div ref={end} />
      </div>
    </Sheet>
  );
}
