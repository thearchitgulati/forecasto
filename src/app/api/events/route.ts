import { rateLimited } from "@/lib/server/guard";
import { bump } from "@/lib/server/store";
import { countsFor } from "@/lib/stats";

// Anonymous analytics sink. The analytics tool is still to be chosen (see PRD), so
// events are validated and written to the server log as one JSON line each, with no
// IP, name, location or travel habit. Alert events also add to a daily total.

const EVENTS = new Set([
  "app_open",
  "location_set",
  "onboarding_step",
  "onboarding_done",
  "recommendation_shown",
  "all_clear_shown",
  "install_prompt_shown",
  "install_accepted",
  "install_dismissed",
  "app_installed",
  "units_changed",
  "refresh_tap",
  "info_open",
  "alerts_card_shown",
  "alerts_turn_on_tap",
  "alerts_permission",
  "alerts_enabled",
  "alerts_disabled",
  "alert_opened",
  "alert_rated",
  "advice_rated",
  "work_added",
  "work_removed",
  "activity_added",
  "plan_added",
  "day_active",
  "kept",
  "missed",
  "question_asked",
  "activity_removed",
  "activity_dayoff_open",
]);

const ALLOWED_PROPS = new Set(["mode", "region", "visit", "method", "step", "result", "count", "ids", "platform", "units", "metric", "trip", "lead"]);

export async function POST(req: Request) {
  if (rateLimited(req, 120)) return new Response(null, { status: 429 });
  try {
    const body = await req.json();
    if (!body || typeof body.event !== "string" || !EVENTS.has(body.event)) return new Response(null, { status: 400 });
    const id = typeof body.id === "string" && /^[a-z0-9]{8,32}$/.test(body.id) ? body.id : "invalid";
    const props: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(body.props ?? {})) {
      if (ALLOWED_PROPS.has(k) && (typeof v === "string" || typeof v === "number")) props[k] = typeof v === "string" ? v.slice(0, 64) : v;
    }
    console.log(JSON.stringify({ t: new Date().toISOString(), event: body.event, id, props }));
    for (const count of countsFor(body.event, props.result, props.ids)) await bump(count);
    return new Response(null, { status: 204 });
  } catch {
    return new Response(null, { status: 400 });
  }
}
