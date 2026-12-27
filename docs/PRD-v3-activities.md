# Forecasto v3 release 2: best time for your run, walk or ride (PRD)

Status: **built on branch `v3-activities`, not released.** Items marked **Decided** came from the planning conversation; everything else is a proposal.

## Problem
People who run, walk a dog or cycle have to read hourly rain, heat, air and wind themselves to choose a time. Forecasto only advises on the commute, so on a day off it has little to say.

## Goals and success measures (targets are proposals)
| Goal | Measure | Target |
|---|---|---|
| People tell us what they do | Users who add at least one activity | 25% |
| The suggested time is useful | "Yes" share of "Was this helpful?" on the activity card | 75% |
| A reason to open the app on non-commute days | Users with an activity who open on a day off | 40% |

We can't measure repeat visits per person without IDs, so the last one is a daily total of opens on non-commute days.

## Scope
- Activities first; sensitivities follow as their own small release. **Decided**
- Running, dog walks, cycling. **Decided**
- The best time falls inside the user's usual times. **Decided**
- In the app only; no notifications yet. **Decided**

**Not in this release:** hiking, kids' activities, weekend or multi-day planning, activity alerts, a separate location for activities, fitness tracking.

## User stories
- As a runner, I want to know the best hour this evening, so I go when it's dry and the air is decent.
- As a dog owner, I want to be told when it's too hot or slippery, so I shift the walk.
- As a cyclist, I want to hear about gusts, fog and ice before I set off.

## Experience

### Setting it up
- A one-time card on the home screen: "Do you run, walk a dog or cycle?" Onboarding stays as it is.
- For each activity, pick usual times: Morning (5–9), Midday (11–2), Evening (5–9). More than one is allowed.
- Edit or remove in Settings.

### The card
| Situation | Example |
|---|---|
| A good hour exists | "Run around 7 PM. Dry, 18°C, good air." |
| Only a fair hour | "7 AM is your best bet for a walk. Dry, but the air is poor." |
| No suitable hour | "Not a good evening for a ride: rain all through. Tomorrow 7 AM looks better." |
| Today's times have passed | Shows tomorrow |

One card for all activities, one line each. "Was this helpful?" once a day.

## Rules
Every suggestion comes from the live forecast. For each hour inside the usual times:

**Ruled out** if any of these is forecast:
| Condition | Level | Applies to |
|---|---|---|
| Thunderstorm | Storm code | All |
| Ice or snow | Same rules as commute advice | Running, cycling |
| Heavy chance of rain | 60% or more | All |
| Dense fog | Under 200 m | Running, cycling |
| Very unhealthy air | AQI 201 or more | All |
| Extreme heat | Country's extreme heat level | All |
| Strong gusts | 50 km/h or more | Cycling |

**Ranked** among what's left: less rain, then cleaner air, then comfortable temperature, then less wind, then daylight.

**Said plainly when it matters:** poor air (AQI 151–200), may be icy (dog walks), hot pavements for dogs, dark at that hour.

Official support for the wording: Met Office (hot pavements and paws), AirNow particle guide (reduce long or intense activity in unhealthy air), NHS (heat), CDC (thunderstorms).

## Privacy
- Activities and times stay in the browser. Nothing new goes to the server.
- Ratings and usage are daily totals by activity, with no names, places or IDs.
- The privacy page gets one line saying so.

## Technical notes
- Uses the forecast the app already loads; no new service or cost.
- A small separate rules module with tests; the commute engine is unchanged.

## Risks
| Risk | Mitigation |
|---|---|
| "Best time" reads as a promise of safety | Say what the forecast shows; never "safe" |
| The home screen gets crowded | One card for all activities, placed after commute advice and trips |
| Air data is missing in some places | Leave air out of the line rather than calling it good |
| Levels are our own guesses | Review ratings after two weeks |

## Open questions
1. Should the card show on commute days too? Proposed: yes.
2. Is running in rain fine for some people? Proposed: leave it to the sensitivities release.
