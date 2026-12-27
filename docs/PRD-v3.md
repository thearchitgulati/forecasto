# Forecasto v3: smarter for your day (PRD)

Status: **releases 1 and 2 (activities) are live. Sensitivities, extra scenarios and release 3 are built on `v3-finish`, not released.** Items marked **Decided** came from the planning conversation; everything else is a proposal.

## Releases

v3 ships in small releases. **Decided**

| Release | What | Why this order |
|---|---|---|
| 1 | Helpful rating, Home and Work places | The rating starts telling us which advice is wrong while the rest is built |
| 2 | Activities and sensitivities, more scenarios and regional hazards | Widens who the advice is for |
| 3 | Tap-only chat with ready-made questions, no AI | Better once activities exist |

This document details release 1. Releases 2 and 3 get their own planning.

## Release 1

### Problem
- A commute has two ends, but Forecasto only knows one place, so the trip home is judged with the wrong forecast when work is somewhere else.
- We can't tell whether in-app advice is right. Only alerts can be rated today.

### Goals and success measures (targets are proposals)
| Goal | Measure | Target |
|---|---|---|
| Advice for the trip home is about the right place | Share of users who add Work | 30% |
| Learn which advice is wrong | Share of answers rated | 5% |
| Advice is trusted | Share of ratings that are "helpful" | 80% |

### Not in release 1
More than two saved places, map picking, live traffic, commute routes, rating every advice card (**Decided**), free-text feedback.

### Home and Work
- Two places only: Home and Work. **Decided**
- Each trip uses its own place: leaving uses Home, heading back uses Work. **Decided**
- Work is optional. Without it, everything behaves as today.
- The place a user has now becomes Home. Nothing to redo.
- Add, change or remove Work in Settings, with the same city search used today. A one-time card on the home screen suggests adding it.
- The home screen says which place each trip line is for.
- Country thresholds and units follow Home.
- Times are read in Home's time zone. Work in another time zone is not supported; say so when it's picked.
- If Work's forecast can't be loaded, show Home's and say the trip home is using it.

### Helpful rating
- One "Was this helpful?" with Yes and No under the main advice only. **Decided**
- One rating per advice per day; after answering it says thanks and stays quiet.
- Stored as daily totals by scenario, with no names, places or IDs.
- Readable through the existing admin report.
- Not shown on the all-clear message.

### Privacy
- Home and Work stay in the browser.
- For alert users only, the server also stores Work, rounded to about 1 km. Removing Work removes it from the record.
- The privacy page and the alert opt-in text must say two locations, before release.

### Technical notes
- Fetch up to two forecasts; the rules engine takes one per trip window.
- Alert record gains an optional `work` place; the scheduler uses it for the return trip. Records without it keep working.
- Forecasts stay cached per rounded place.
- Ratings add to the existing daily totals in Upstash.
- Test: no Work set, Work in a different town, Work forecast failing, removing Work, old alert records.

### Risks
| Risk | Mitigation |
|---|---|
| A second location weakens the privacy promise | Optional, rounded, deleted on removal, stated plainly |
| Two places confuse the main advice | Name the place on each trip line |
| Too few ratings to learn from | Keep it one tap; review totals after two weeks |

## Open questions
1. Should alerts also have a cleanup for records that have not been reachable for a long time?
2. Should a "No" ask why (too cautious, missed it, wrong timing)? Proposed: not in release 1.

## Release 2 (rest) and release 3, as built

- **Sensitivities:** cold, heat, rain, poor air, chosen in Settings. Warnings start sooner: 5°C earlier for cold and heat, rain from 50%, air from AQI 101. Pollen is left out: the forecast service covers it in Europe only.
- **Extra scenarios:** thunderstorms, heavy rain, strong winds for drivers and walkers, strong sun. The "38 scenarios" list in the first PRD was never written out, so these are the gaps we could see.
- **Assistant:** tap-only questions answered from the forecast and the advice rules. No AI, no free typing.
- **Old alert records:** deleted after 180 days with no app open and no alert sent.
