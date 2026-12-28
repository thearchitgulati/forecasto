"use client";
import { Sheet } from "./Sheet";

export function PrivacyNote({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Your privacy" onClose={onClose}>
      <div className="prose">
        <p>Forecasto has no accounts. Unless you turn on alerts, it keeps no database of users.</p>
        <ul>
          <li>Your name, how you travel and your times stay in this browser. They’re never sent to us, unless you turn on alerts (see below).</li>
          <li>To get the forecast, our server receives your home and work places rounded to about 1 km, never your exact position.</li>
          <li>Your plans stay in this browser too, unless you turn on alerts.</li>
          <li>If you add activities, they and your usual times stay in this browser. We only count totals, such as how many people added running.</li>
          <li>A small cookie remembers your place and units. Nothing else.</li>
          <li>We count daily users with a random ID that isn’t linked to you, your place or your habits.</li>
          <li>To learn whether the app is useful, we add up how many people are new or have stayed a while, how many have alerts on, and what people say we missed. These are totals only.</li>
          <li>“Reset my data” in settings deletes everything Forecasto has stored on this device, and your alert record if you have one.</li>
        </ul>
        <p>If you turn on alerts, we keep a small record on our server so we can message you before you leave: your notification address, your home and work areas rounded to about 1 km, your usual times and days, the names, days and times of your plans, how you travel, any weather you’ve said bothers you, your units and your first name (only while “Use my name in alerts” is on). No email, no account, and never your movements. “Turn off” in settings deletes it straight away, and it is also deleted after six months with no app opens and no alerts.</p>
        <p>We keep daily totals of how alerts are used, such as how many were sent or rated useful. They are only numbers, not linked to anyone.</p>
        <p>Without alerts nothing about you is stored on a server, so your phone and laptop are set up separately.</p>
      </div>
    </Sheet>
  );
}
