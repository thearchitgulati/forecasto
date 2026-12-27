"use client";
import { useState } from "react";
import { store } from "@/lib/storage";
import { track } from "@/lib/analytics";

/** One quiet question under the main advice. Once per piece of advice per day. */
export function Helpful({ id, date }: { id: string; date: string }) {
  const key = `${date}:${id}`;
  const [already] = useState(() => store.getRated().includes(key));
  const [done, setDone] = useState(false);
  if (already && !done) return null;
  const rate = (result: "yes" | "no") => {
    store.addRated(key);
    track("advice_rated", { ids: id, result });
    setDone(true);
  };
  return (
    <div className="helpful" role="group" aria-label="Rate this advice">
      {done ? (
        <span role="status">Thanks for telling us.</span>
      ) : (
        <>
          <span>Was this helpful?</span>
          <button onClick={() => rate("yes")}>Yes</button>
          <button onClick={() => rate("no")}>No</button>
        </>
      )}
    </div>
  );
}
