import "server-only";
import { sendNotification, setVapidDetails } from "web-push";
import type { AlertMessage, PushSub } from "../alerts";

// Web Push with VAPID. The subject is the site's URL, not an email, because push services see it.
const SUBJECT = process.env.VAPID_SUBJECT || "https://forecasto-three.vercel.app";

export const vapidPublicKey = () => process.env.VAPID_PUBLIC_KEY || "";
export const pushConfigured = () => !!process.env.VAPID_PUBLIC_KEY && !!process.env.VAPID_PRIVATE_KEY;

export type SendResult = "sent" | "gone" | "failed" | "dry";

/** Push services we accept subscriptions from, so the subscribe endpoint cannot be used to make us call arbitrary hosts. */
const HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.notify\.windows\.com$/, /(^|\.)push\.apple\.com$/];
export function allowedEndpoint(endpoint: string): boolean {
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && HOSTS.some((h) => h.test(u.hostname)) && endpoint.length < 1000;
  } catch {
    return false;
  }
}

export async function sendPush(sub: PushSub, msg: AlertMessage): Promise<SendResult> {
  if (!pushConfigured()) {
    // Development only: show what would have been sent.
    if (process.env.NODE_ENV !== "production") {
      console.info("[alerts dry run]", msg.title, "|", msg.body);
      return "dry";
    }
    return "failed";
  }
  try {
    setVapidDetails(SUBJECT, process.env.VAPID_PUBLIC_KEY!, process.env.VAPID_PRIVATE_KEY!);
    // TTL: an alert is worthless once the trip has started, so let the push service drop it after 30 minutes.
    await sendNotification(sub, JSON.stringify(msg), { TTL: 30 * 60, urgency: "normal", topic: msg.tag.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32) });
    return "sent";
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    return status === 404 || status === 410 ? "gone" : "failed";
  }
}
