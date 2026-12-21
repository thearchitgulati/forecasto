"use client";
import { Sheet } from "./Sheet";

export function PrivacyNote({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Your privacy" onClose={onClose}>
      <div className="prose">
        <p>Forecasto has no accounts and no database of users.</p>
        <ul>
          <li>Your name, how you travel and your times stay in this browser only. They’re never sent to us.</li>
          <li>To get the forecast, our server receives your place rounded to about 1 km, never your exact position.</li>
          <li>A small cookie remembers your place and units. Nothing else.</li>
          <li>We count daily users with a random ID that isn’t linked to you, your place or your habits.</li>
          <li>“Reset my data” in settings deletes everything Forecasto has stored on this device.</li>
        </ul>
        <p>Because nothing is stored on a server, your phone and laptop are set up separately.</p>
      </div>
    </Sheet>
  );
}
