"use client";
import { useState } from "react";
import { MAX_PLANS, PRESETS, type Plan, type PlanKind, type PlanRead } from "@/lib/plans";
import { dayOfWeek, fmtTime } from "@/lib/format";
import { Sheet } from "./Sheet";

export type PlanRow = { plan: Plan; when: string; read: PlanRead | null };

export function PlansCard({ rows, onEdit }: { rows: PlanRow[]; onEdit: () => void }) {
  return (
    <section className="card" aria-labelledby="plans-h">
      <div className="card__head">
        <h2 id="plans-h" className="card__title">
          Your plans
        </h2>
        <button className="link trips__edit" onClick={onEdit}>
          {rows.length ? "Edit" : "Add a plan"}
        </button>
      </div>
      {rows.length ? (
        <ul className="coming">
          {rows.map(({ plan, when, read }) => (
            <li key={plan.id}>
              <span className="coming__when">{when}</span>
              <strong>{plan.name}</strong>
              <span>{read ? read.text : "The forecast doesn’t reach that day yet."}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="alerts-card__text">A school run, washing day or a picnic: add anything the weather could get in the way of.</p>
      )}
    </section>
  );
}

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const daysText = (p: Plan) => {
  if (p.date) return `${DAYS[dayOfWeek(p.date)]} ${Number(p.date.slice(8))}/${Number(p.date.slice(5, 7))}`;
  if (p.days.join() === "1,2,3,4,5") return "Weekdays";
  if (p.days.join() === "0,6") return "Weekends";
  if (p.days.length === 7) return "Every day";
  return p.days.map((d) => DAYS[d].slice(0, 3)).join(", ");
};

type Draft = { kind: PlanKind; name: string; days: number[]; date: string; once: boolean; from: string; to: string };
const draftOf = (kind: PlanKind): Draft => {
  const p = PRESETS.find((x) => x.kind === kind)!;
  return { kind, name: p.name, days: p.days, date: "", once: false, from: p.from, to: p.to };
};

export function PlansSheet({ plans, today, now, h12, onChange, onClose }: { plans: Plan[]; today: string; /** "HH:MM" at the place. */ now: string; h12: boolean; onChange: (p: Plan[], added?: PlanKind) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const set = (patch: Partial<Draft>) => setDraft((d) => d && { ...d, ...patch });
  const problem = !draft
    ? ""
    : !draft.name.trim()
      ? "Give it a name."
      : draft.once ? (!draft.date || draft.date < today ? "Pick a day from today." : "") : !draft.days.length ? "Pick at least one day." : "";
  const orderProblem = !draft ? "" : draft.from >= draft.to ? "The end needs to be after the start." : draft.once && draft.date === today && draft.to <= now ? "That time has already passed today." : "";

  const add = () => {
    if (!draft || problem || orderProblem) return;
    const plan: Plan = {
      id: Date.now().toString(36),
      kind: draft.kind,
      name: draft.name.trim().slice(0, 40),
      days: draft.once ? [] : draft.days,
      date: draft.once ? draft.date : undefined,
      from: draft.from,
      to: draft.to,
    };
    onChange([...plans, plan], plan.kind);
    setDraft(null);
  };

  return (
    <Sheet title="Your plans" onClose={onClose} full>
      <div className="settings">
        {plans.length > 0 && (
          <section>
            {plans.map((p) => (
              <div className="row" key={p.id}>
                <div>
                  <strong>{p.name}</strong>
                  <span className="muted">
                    {daysText(p)}, {fmtTime(p.from, h12)} to {fmtTime(p.to, h12)}
                  </span>
                </div>
                <button className="btn btn--ghost btn--sm" onClick={() => onChange(plans.filter((x) => x.id !== p.id))} aria-label={`Remove ${p.name}`}>
                  Remove
                </button>
              </div>
            ))}
          </section>
        )}

        {!draft ? (
          plans.length >= MAX_PLANS ? (
            <p className="muted small">{MAX_PLANS} plans is the most for now. Remove one to add another.</p>
          ) : (
            <section>
              <h3>Add a plan</h3>
              <div className="chips" role="group" aria-label="Kind of plan">
                {PRESETS.map((p) => (
                  <button key={p.kind} type="button" className="chip" onClick={() => setDraft(draftOf(p.kind))}>
                    {p.label}
                  </button>
                ))}
              </div>
            </section>
          )
        ) : (
          <section>
            <h3>{PRESETS.find((p) => p.kind === draft.kind)!.label}</h3>
            <p className="muted small">{PRESETS.find((p) => p.kind === draft.kind)!.hint}</p>
            <label className="field">
              <span>Name</span>
              <input className="input" value={draft.name} maxLength={40} placeholder="Saturday picnic" onChange={(e) => set({ name: e.target.value })} />
            </label>
            <div className="chips" role="group" aria-label="How often">
              <button type="button" className="chip" aria-pressed={!draft.once} onClick={() => set({ once: false })}>
                Every week
              </button>
              <button type="button" className="chip" aria-pressed={draft.once} onClick={() => set({ once: true })}>
                Just once
              </button>
            </div>
            {draft.once ? (
              <label className="row">
                <span>Which day</span>
                <input type="date" value={draft.date} min={today} onChange={(e) => set({ date: e.target.value })} />
              </label>
            ) : (
              <div className="days" role="group" aria-label="Days">
                {DAYS.map((d, i) => (
                  <button key={d} type="button" className="day" aria-label={d} aria-pressed={draft.days.includes(i)} onClick={() => set({ days: draft.days.includes(i) ? draft.days.filter((x) => x !== i) : [...draft.days, i].sort() })}>
                    {d[0]}
                  </button>
                ))}
              </div>
            )}
            <label className="row">
              <span>{draft.kind === "school" ? "Drop off" : "From"}</span>
              <input type="time" value={draft.from} onChange={(e) => e.target.value && set({ from: e.target.value })} />
            </label>
            <label className="row">
              <span>{draft.kind === "school" ? "Pick up" : "To"}</span>
              <input type="time" value={draft.to} onChange={(e) => e.target.value && set({ to: e.target.value })} />
            </label>
            {(problem || orderProblem) && <p className="muted small">{problem || orderProblem}</p>}
            <div className="row">
              <button className="btn btn--primary" onClick={add} disabled={!!problem || !!orderProblem}>
                Add plan
              </button>
              <button className="btn btn--ghost btn--sm" onClick={() => setDraft(null)}>
                Cancel
              </button>
            </div>
          </section>
        )}
        <button className="btn btn--ghost" onClick={onClose}>
          Done
        </button>
      </div>
    </Sheet>
  );
}
