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

## Phase 2: US, Canada, UK and Australia

Status: **built on branch `world-cities`, not released.** Cold levels are our own (CA -25, US -18, GB -5, AU 0, IN 5 °C feels-like), not taken from weather services.

### Decisions
- Add snow, ice, extreme cold and UV as risk types. **Decided**
- Snow and ice lead the main advice and alerts, not only the city card. **Decided**
- Bushfire and wildfire danger are left out for now; smoke shows through the air quality reading. **Decided**
- Unchanged: official sources only, and nothing shows unless the live forecast has the risk.

### Live triggers (proposed)
| Risk | Shows when the next 24 hours have |
|---|---|
| Snow | Snow or snow-shower weather codes |
| Ice | Freezing rain or drizzle, or temperature at or below 0°C with rain or snow in the hours before |
| Extreme cold | Feels-like below a per-country level, to be taken from each weather service |
| UV | UV index 8 or more |

The app reads forecast data only, not road conditions, so wording must say "may be icy", never that a road is icy.

### Order (proposed)
| Step | What | Why |
|---|---|---|
| 1 | Snow and ice in advice, alerts and trip labels | Protects everyone in these countries at once; it's winter now |
| 2 | City cards: New York, Chicago, Toronto, Montreal | Heaviest winter risk |
| 3 | City cards: Los Angeles, Houston, Vancouver, London, Manchester | |
| 4 | City cards: Sydney, Melbourne, Brisbane, with heat and UV | Summer there now, so could move earlier |

### Official sources to allow
| Country | Domains |
|---|---|
| US | weather.gov and other .gov |
| Canada | canada.ca, gc.ca and provincial or city government sites |
| UK | metoffice.gov.uk and other .gov.uk, nhs.uk |
| Australia | bom.gov.au and other .gov.au |

City government sites outside these are added by name, as was done for Kolkata.

### To check during the build
- Whether each weather service's site allows its pages to be fetched and quoted.
- Past-hour data for the icy-road rule: today the app holds only forecasts from midnight.
