"use client";
import { ACTIVITIES, SLOTS, type ActivityPrefs, type Suggestion } from "@/lib/activities";
import { Sheet } from "./Sheet";
import { Helpful } from "./Helpful";

const ID = { run: "V1", dog: "V2", cycle: "V3" } as const;

/** Picking a time adds the activity; clearing its times removes it. */
export function ActivityPicker({ value, onChange }: { value: ActivityPrefs; onChange: (v: ActivityPrefs) => void }) {
  return (
    <>
      {ACTIVITIES.map((a) => {
        const picked = value[a.id] ?? [];
        return (
          <div className="field" key={a.id}>
            <span>{a.label}</span>
            <div className="chips" role="group" aria-label={`${a.label} times`}>
              {SLOTS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className="chip"
                  aria-pressed={picked.includes(s.id)}
                  onClick={() => onChange({ ...value, [a.id]: picked.includes(s.id) ? picked.filter((x) => x !== s.id) : [...picked, s.id] })}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        );
      })}
    </>
  );
}

export function ActivitySheet({ value, onChange, onClose }: { value: ActivityPrefs; onChange: (v: ActivityPrefs) => void; onClose: () => void }) {
  return (
    <Sheet title="Your activities" onClose={onClose}>
      <div className="settings">
        <p className="muted small">Pick when you usually go. Morning is 5 to 9, midday 11 to 2, evening 5 to 9.</p>
        <ActivityPicker value={value} onChange={onChange} />
        <button className="btn btn--primary" onClick={onClose}>
          Done
        </button>
      </div>
    </Sheet>
  );
}

export function ActivityOffer({ onAdd, onDismiss }: { onAdd: () => void; onDismiss: () => void }) {
  return (
    <aside className="card alerts-card" aria-labelledby="activity-offer-h">
      <h2 id="activity-offer-h" className="alerts-card__title">
        Do you run, walk a dog or cycle?
      </h2>
      <p className="alerts-card__text">Get the best time to go, from the live forecast.</p>
      <div className="alerts-card__actions">
        <button className="btn btn--primary btn--sm" onClick={onAdd}>
          Add activities
        </button>
        <button className="btn btn--ghost btn--sm" onClick={onDismiss}>
          Not now
        </button>
      </div>
    </aside>
  );
}

export function ActivityCard({ items, date, onEdit }: { items: Suggestion[]; date: string; onEdit: () => void }) {
  if (!items.length) return null;
  return (
    <section className="card" aria-labelledby="activity-h">
      <div className="card__head">
        <h2 id="activity-h" className="card__title">
          Best time to go
        </h2>
        <button className="link trips__edit" onClick={onEdit}>
          Edit
        </button>
      </div>
      <ul className="coming">
        {items.map((s) => (
          <li key={s.activity}>
            <strong>{s.headline}</strong>
            <span>{s.detail}</span>
          </li>
        ))}
      </ul>
      {/* One rating a day: by activity when there is only one, otherwise for the card. */}
      <Helpful id={items.length === 1 ? ID[items[0].activity] : "V0"} date={date} />
    </section>
  );
}
