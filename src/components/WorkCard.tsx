"use client";

/** Suggests adding Work, once. */
export function WorkCard({ onAdd, onDismiss }: { onAdd: () => void; onDismiss: () => void }) {
  return (
    <aside className="card alerts-card" aria-labelledby="work-h">
      <h2 id="work-h" className="alerts-card__title">
        Work somewhere else?
      </h2>
      <p className="alerts-card__text">Add it and your trip home is checked against the weather there.</p>
      <div className="alerts-card__actions">
        <button className="btn btn--primary btn--sm" onClick={onAdd}>
          Add work
        </button>
        <button className="btn btn--ghost btn--sm" onClick={onDismiss}>
          Not now
        </button>
      </div>
    </aside>
  );
}
