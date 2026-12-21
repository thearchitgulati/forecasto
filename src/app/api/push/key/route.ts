import { json } from "@/lib/server/guard";
import { pushConfigured, vapidPublicKey } from "@/lib/server/push";
import { storeConfigured } from "@/lib/server/store";

// The public VAPID key is meant to be public; it is how the browser ties a subscription to this server.
export async function GET(req: Request) {
  void new URL(req.url); // reading the request keeps this route dynamic, so it reflects the server's settings, not the build's
  if (!pushConfigured() || !storeConfigured()) return json({ enabled: false });
  return json({ enabled: true, key: vapidPublicKey() }, 200, 3600);
}
