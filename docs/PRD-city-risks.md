# This season in your city (PRD)

Status: **built for the six Indian cities on branch `city-risks`, not released. Other countries not started.** Items marked **Decided** came from the planning conversation; everything else is a proposal.

## Principle
**Every warning, alert and summary comes from current conditions. Past data and research only help explain trends and word the advice; they never trigger anything.** **Decided**

## Why
Weather apps report today's numbers. They don't say what a place is known for at this time of year, such as fog on Delhi's highways around New Year. Forecasto should: "weather that's relevant to you".

The forecast alone misses some of this. Past model data for Delhi showed **no foggy days** in January 2023 or 2025, so local risks can't be worked out from weather data and have to be researched.

## What the user sees
- A **"Good to know in Delhi"** card on the home screen, only when the next 24 hours of forecast show that risk. **Decided**
- Up to two risks, most dangerous first: what to expect, when in the day, and what to do ("go after 10 AM", "avoid underpasses after heavy rain").
- It adds local context to a live condition. No live condition, no card.
- A link to the official source for each.
- Dismissible for a week. No card when there is nothing to say or the city isn't covered.
- No new notifications. **Decided**

## Which cities
All five launch countries from the start. **Decided** Proposed first set (18):

| Country | Cities |
|---|---|
| India | Delhi NCR, Mumbai, Bengaluru, Kolkata, Chennai, Hyderabad |
| US | New York, Los Angeles, Chicago, Houston |
| Canada | Toronto, Vancouver, Montreal |
| UK | London, Manchester |
| Australia | Sydney, Melbourne, Brisbane |

## Source rule
- **Official sources only**: national weather services, government disaster, health, road or transport bodies. **Decided**
- No news articles, blogs or social posts as the only support.
- Entries meeting this rule are published without separate approval. **Decided**
- A city or month with no official support gets no entry. Coverage will be uneven, and that's acceptable.
- Advice to the user ("drive with low beams") must also come from the source, not be invented.

## How it works
- A data file in the app's code. No database and no AI while the app runs.
- Each entry: city, months, risk type, time of day, short text, what to do, source name and link, date checked.
- A user's Home is matched to a covered city by distance (about 50 km).
- Every entry is rechecked once a year; an entry unchecked for 15 months is hidden automatically.
- Tests reject entries without an official-domain source or a check date.

## Measures (proposed targets)
| Measure | Target |
|---|---|
| Users in covered cities who keep the card (don't dismiss at first sight) | 60% |
| "Helpful" share when rated | 80% |

## Risks
| Risk | Mitigation |
|---|---|
| A wrong or generic safety note costs trust | Official sources only, link shown, yearly recheck |
| Card read as today's forecast | "Typical for this time of year" label |
| No review before publishing | Every entry is visible with its source in the code history, and can be removed in one change |
| Home screen gets crowded | One card, two risks at most, dismissible |

## Out of scope for now
Notifications about seasonal risks, cities outside the list, notes for highways or neighbourhoods, live traffic or accident data.
