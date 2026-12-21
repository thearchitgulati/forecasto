{"verdict":"allow","rev":28,"data":{"rev":28,"xml":"
# Forecasto: detailed PRD
 · 

## Overview
The product is a weather app that tells people what to do, not just what the weather is. It turns the forecast into personal advice for commuters and people planning outdoor activities, such as “Take the metro; rain from 5:40 PM” or “Carry a jacket; it drops to 9°C by the time you head home.” It’s an installable, responsive web app built on Next.js, with no AI and no accounts. Every answer comes from rules written ahead of time, and every preference stays in the user’s browser.
Name: Forecasto, decided on 21 December 2026. No app or company with this name was found. forecasto.com is registered by someone else; getforecasto.com is unregistered, and forecasto.app, .io and .co have no DNS records. Trademark search and the logo are still to do.
Tagline: to be decided with the name. Working line: “Weather, decided.”
Problem it solves: weather apps show a lot of data, like temperature, rain chance, wind, UV and radar, but leave people to work out what it means for their day. This app answers the questions people actually have: when to leave, what to carry or wear, how to travel, and whether to go out at all.
Field
 | Value
 | 
Status
 | In development
 | 
v1 launch
 | 21 December 2026
 | 
v2 launch
 | About a week after v1
 | 
Platform
 | Responsive web app (PWA) on Next.js, installable on phones and laptops
 | 
Regions with insights
 | Canada, USA, India, Australia, United Kingdom; forecast only elsewhere
 | 
Related docs
 | The Forecasto 3-pager PRD, including the App Store research and the scenario library
 | 

## Problem and validation
Weather affects people’s lives more than they realize, and today’s apps leave the hardest part, deciding what to do, to the user.
Problem statement: weather apps show temperature, rain chance, wind, UV, air quality and radar, but people struggle to turn that data into decisions. Commuters and people planning outdoor activities face a weather-dependent choice almost every day: when to leave, what to carry or wear, how to travel, and whether to go out at all.
Who faces it: daily commuters, and anyone planning outdoor activities that weather affects.
How users benefit: a clear recommendation with a one-line reason, instead of numbers to interpret.
Why now: the market is crowded, yet people still struggle. Apps compete on data, radar and accuracy, so clear advice can stand out. Users are open to switching: a third of reviews in our research were 1–2 stars.
Business value: not decided yet.

### What the research found
3,140 US App Store reviews of 12 weather apps were analyzed, from The Weather Channel and AccuWeather to CARROT, Windy and MyRadar.
- Accuracy is expected, not a differentiator. It comes up in 30% of reviews, equally often in praise and in complaints.

- Apps lose people by getting in the way. Among 1–2★ reviews: redesigns that break habits 40%, paywalls 33%, ads 27%, bugs and slow loading 22%.

- People glance; they don’t browse. They check several times a day for quick decisions. Widgets, radar and accurate rain-start alerts are the most loved features.

- Loyalty is high but fragile. Many reviewers had used one app for 5–10+ years and left after one bad update.

- Many use more than one app, typically one for the forecast and another for radar.

Limits: reviewers skew toward strong opinions, keyword tagging is approximate, only the US store was covered, and Apple’s built-in Weather app has no reviews. The full analysis is in the 3-pager PRD, and the raw data is in research/ in the project.

## Goals, non-goals and success metrics
The product’s job is to get a user from opening the app to a clear, personal decision for their day in under 5 seconds, with zero or one tap.
Goals, in priority order
- Turn the forecast into a personal recommendation for the user’s commute and activities, with a one-line reason.

- Become a daily habit: the first thing people check before leaving home.

- Cover all kinds of weather, not just rain: cold, heat, sun, wind, fog, snow and air quality.

- Feel premium, with rich visuals and animations, on phones and laptops alike.

- Respect privacy: no accounts, and personal preferences never leave the browser.

Non-goals
- AI-generated answers and free-text questions.

- Insights outside Canada, the USA, India, Australia and the UK at launch. Other regions get the forecast only.

- User accounts, and syncing preferences between devices.

- Live traffic data in v1. Delay advice is general, such as “rain usually slows traffic”.

- Radar maps, and a full severe-weather alert service.

- Native iOS and Android apps.

Success metrics. Targets are first drafts, to be set properly after a pilot.
Priority
 | Metric
 | Draft target
 | Why it matters
 | 
1 (main measure)
 | Daily active users (DAU), plus DAU ÷ monthly active users
 | DAU growing week over week; DAU ÷ MAU of 30%
 | Shows people rely on it daily, not just try it once.
 | 
2
 | Share of answers rated helpful (v2)
 | 80%
 | Tests the core hypothesis: people want decisions, not data.
 | 
3
 | Return after 7 and after 30 days
 | 30% and 15%
 | Weather apps live or die on habit.
 | 
4
 | New users who answer at least one onboarding question
 | 60%
 | Personal answers depend on it.
 | 
5
 | Users with 3+ visits who install the app
 | 20%
 | Installed users return more and keep their settings on iPhone.
 | 
6
 | Weekly users who tap at least one chat question (v2)
 | 50%
 | Shows whether the chat format adds value.
 | 
Guardrail
 | Time to first recommendation (75th percentile, mobile)
 | Under 2.5 s
 | The recommendation is the product.
 | 
Guardrail
 | Sessions in launch regions with at least one recommendation
 | 90%
 | Users should rarely see no advice.
 | 

## Target users and use cases
Two groups make a weather-dependent decision almost every day: daily commuters, and people planning outdoor activities. The three personas below are drafts built from the review research, to be checked in user interviews.
Persona
 | Who they are
 | What catches them out
 | 
Maya, the bike commuter
 | 29, bikes 5 km to work; switches to the metro or car when it’s rainy, too cold, very windy or scorching
 | A dry, mild morning that turns into a wet or cold ride home
 | 
Daniel, the driving parent
 | 41, drives the kids to school at 7:30, then goes on to the office
 | Rain, fog or snow delays he only discovers once he’s stuck; dressing the kids for the whole day
 | 
Sam, the outdoor planner
 | 34, runs most mornings, hikes on weekends, sensitive to air pollution
 | Heat, UV, wind and smog as much as rain; juggles three apps to decide
 | 

### Jobs to be done
Persona
 | When…
 | I want to…
 | So I can…
 | 
Maya
 | I’m getting ready for work
 | know whether rain, cold, wind or heat make biking a bad idea
 | pick the bike, metro or car before I leave
 | 
Maya
 | I’m leaving on a dry morning
 | know the chance of rain or cold on my way back
 | carry a raincoat or jacket only when it’s worth it
 | 
Daniel
 | I’m about to leave home
 | know if rain, fog or snow will slow traffic
 | leave early enough to drop the kids off on time
 | 
Daniel
 | I’m getting the kids ready
 | know what the whole day will be like
 | send them out with the right jacket, sun hat or raincoat
 | 
Sam
 | I’m planning a run on a very hot day
 | know when the heat and UV ease
 | go out when it’s safe and comfortable
 | 
Sam
 | I’m planning the weekend
 | know which day is best for a hike
 | commit to a day without checking three apps
 | 
Anyone
 | I’m thinking of going out late at night
 | know if dangerous winds or storms are coming
 | stay in, or get home before it hits
 | 

### Key moments in the day
- The night before: plan tomorrow, such as bike or metro, run time, or which day for the hike.

- The morning before leaving: what to wear, what to carry, when to leave.

- Before heading home: whether the trip back changes.

- Weekend planning: the best day and time for activities.

### Use cases
Use case
 | Example answer
 | 
When to leave
 | Leave 10 minutes earlier; rain starts at 8:15.
 | 
What to carry or wear
 | Carry an umbrella: 45% chance of rain around 6 PM when you head home.
 | 
How to travel
 | Too cold to bike, feels like 2°C. Take the metro or car.
 | 
What to expect
 | Rain 8–9 AM usually slows traffic. Leave 10 minutes early.
 | 
Whether to go outside
 | Gusts up to 70 km/h after 10 PM. Avoid going out late tonight.
 | 
Best time for an activity
 | Best time for your run today is 6–8 AM: dry, 16°C, good air.
 | 
Which day to plan for
 | Hike on Saturday: dry and 18°C. Sunday has a 70% chance of rain.
 | 

## Scope
v1 ships today with just enough to test the core idea, advice instead of data, with real users. v2 follows about a week later. This split is agreed.
Area
 | v1 (21 December 2026)
 | v2 (about a week later)
 | 
App shell
 | Responsive, installable Next.js app; install prompt on phones and laptops
 | Notifications before the user leaves
 | 
Location
 | Location access, or city search if declined
 | Several saved places, such as home and work
 | 
Forecast
 | Current conditions, next 24 hours, next 10 days
 | Air quality detail view, sunrise and sunset visuals
 | 
Recommendations
 | Today’s top recommendation on the home screen, from 12 core scenarios
 | The full library of 38 scenarios, plus region-specific hazards
 | 
Chat
 | None
 | Tap-only chat with ready-made questions
 | 
Onboarding
 | Name, how you get around, leave and return times
 | Outdoor activities and personal sensitivities
 | 
Regions
 | Insights in 5 countries with default thresholds and local units; forecast only elsewhere
 | Thresholds tuned per region from feedback
 | 
Feedback and analytics
 | Anonymous analytics counting daily active users
 | Helpful rating on each answer
 | 
Design
 | Animated weather backgrounds and a polished base design
 | Design polish based on the inspirations
 | 

## User flows
Every path ends on the home screen, and returning visitors skip straight to their saved forecast.
Every onboarding question can be skipped. The install prompt appears only after the first recommendation has been seen.

### Daily use
- Open the app, installed or in the browser.

- The saved forecast and recommendation appear at once, then refresh quietly.

- Read the recommendation, and scroll for the hourly and 10-day forecast if needed.

- In v2, tap a chat question, such as “Anything for my trip home?”, for a specific answer.

### Changing settings
Settings let users change their place, units and onboarding answers, reinstall the app from a permanent “Install app” item, read the privacy note and reset their data.

## Functional requirements
These 34 requirements define the product’s behaviour; the IDs are for reference in reviews and QA. v1 covers 28 of them.
ID
 | Area
 | Requirement
 | Release
 | 
FR-1
 | App shell
 | Responsive layout from 360 px phones to 1440 px laptops, with layouts for phone, tablet and laptop widths.
 | v1
 | 
FR-2
 | Install
 | Web app manifest with name, short name, icons (192 px, 512 px and maskable), theme colour and standalone display.
 | v1
 | 
FR-3
 | Install
 | Show the platform’s install prompt (see Install experience) after the first recommendation is shown, never on first load.
 | v1
 | 
FR-4
 | Install
 | Hide the prompt when the app is running installed. Snooze it for 7 days when dismissed.
 | v1
 | 
FR-5
 | Offline
 | Cache the app shell. Offline, show the last forecast and recommendation with an “Updated at” time.
 | v1
 | 
FR-6
 | Location
 | On first visit, explain why location helps, then ask for location access.
 | v1
 | 
FR-7
 | Location
 | If location is declined or unavailable, offer city search with suggestions after 2 characters and a 250 ms debounce.
 | v1
 | 
FR-8
 | Location
 | Work out the country for the chosen location, to pick region rules and units.
 | v1
 | 
FR-9
 | Location
 | Let users change location from the header at any time.
 | v1
 | 
FR-10
 | Onboarding
 | After location, ask 3 optional questions: name, how you get around, and leave and return times. Show progress.
 | v1
 | 
FR-11
 | Onboarding
 | Offer “Skip for now” on every step. Finishing or skipping lands on the home screen.
 | v1
 | 
FR-12
 | Settings
 | Let users edit every onboarding answer, units and location later.
 | v1
 | 
FR-13
 | Onboarding
 | Ask about outdoor activities and personal sensitivities.
 | v2
 | 
FR-14
 | Home
 | Show a greeting with the user’s name if given, today’s top recommendation, and current conditions.
 | v1
 | 
FR-15
 | Home
 | Recommendation card: a headline plus up to 3 recommendations, each with a one-line reason and the chance as a percentage where relevant.
 | v1
 | 
FR-16
 | Forecast
 | Next 24 hours: time, icon, temperature, and chance of rain when 20% or more.
 | v1
 | 
FR-17
 | Forecast
 | Next 10 days: day, icon, low and high, a range bar on a shared scale, and chance of rain when 20% or more.
 | v1
 | 
FR-18
 | Forecast
 | Detail tiles: feels like, humidity, wind and gusts, UV index, air quality, sunrise and sunset.
 | v1
 | 
FR-19
 | Units
 | Units follow the region (°F and mph in the US; °C and km/h in Canada, India and Australia; °C and mph in the UK), with a manual override.
 | v1
 | 
FR-20
 | Visuals
 | Animated background matching the condition and day or night. Respect the reduced-motion setting.
 | v1
 | 
FR-21
 | Regions
 | Outside the 5 launch countries, show the forecast without a recommendation card, with a short note.
 | v1
 | 
FR-22
 | Recommendations
 | Evaluate the v1 scenarios on every forecast load, using the user’s commute windows and the region’s thresholds.
 | v1
 | 
FR-23
 | Recommendations
 | Combine matching scenarios by priority, showing up to 3.
 | v1
 | 
FR-24
 | Recommendations
 | When no scenario applies, show an all-clear line, such as “No weather worries for your commute today.”
 | v1
 | 
FR-25
 | Recommendations
 | The full library of 38 scenarios, plus region-specific hazards.
 | v2
 | 
FR-26
 | Chat
 | Chat screen with ready-made question chips that fit the time of day and the user’s profile.
 | v2
 | 
FR-27
 | Chat
 | Answers appear as chat bubbles from the scenario rules, followed by suggested follow-up questions.
 | v2
 | 
FR-28
 | Chat
 | Thumbs up or down on every answer.
 | v2
 | 
FR-29
 | Notifications
 | Optional notification 30 minutes before leave time with the top recommendation. On iPhone, only for the installed app.
 | v2
 | 
FR-30
 | Privacy
 | Store all personal preferences in the browser only, never on a server.
 | v1
 | 
FR-31
 | Privacy
 | “Reset my data” in settings clears all stored preferences.
 | v1
 | 
FR-32
 | Security
 | Call weather services through the app’s own server routes. No API keys in the browser.
 | v1
 | 
FR-33
 | Analytics
 | Send the anonymous events listed under Analytics.
 | v1
 | 
FR-34
 | Attribution
 | Credit the weather data source in the footer, as its licence requires.
 | v1
 | 

## Onboarding and personalization
Onboarding takes under 45 seconds. It starts with location, then asks short optional questions, answered by tapping or a short entry. Every question can be skipped and has a sensible default, so a user who skips everything still gets useful advice.
Step
 | Question
 | Answers
 | Default if skipped
 | What it unlocks
 | Release
 | 
1
 | Where are you?
 | Location access, or city search
 | Required: no forecast without it
 | The forecast, and the region’s thresholds and units
 | v1
 | 
2
 | What should we call you?
 | First name, up to 20 characters
 | No name; greeting without one
 | A personal greeting, such as “Morning, Maya: take the metro today”
 | v1
 | 
3
 | How do you usually get around?
 | Car, metro/bus, bike, walk (pick any)
 | Car and walk
 | Advice on how to travel and what to expect on the way
 | v1
 | 
4
 | When do you usually leave and come back?
 | Two times
 | 8:00 and 18:00, Monday to Friday
 | When to leave, and advice for the trip home
 | v1
 | 
5
 | What do you do outdoors?
 | Running, cycling, hiking, kids’ activities, dog walks, none
 | None
 | Best time and best day for activities
 | v2
 | 
6
 | Is there anything the weather makes harder for you?
 | Cold, heat, rain, air pollution, pollen
 | None
 | Personal limits, such as cold advice kicking in 5°C sooner
 | v2
 | 
Commute windows come from step 4: 30 minutes either side of the leave time, and an hour either side of the return time.
How personalization shows up:
- The greeting uses the name and the time of day.

- The recommendation card only shows advice for the user’s ways of travelling. Someone who drives never sees bike advice.

- Timing advice refers to the user’s own times, such as “you usually leave at 6:00 PM”.

- In v2, chat questions match the profile and the time of day. A morning commuter sees “Bike or metro today?” and an evening user sees “Anything for my trip home?”

Learning over time (v2): small questions in context instead of a longer onboarding, such as “Do you usually leave around 7:40?” when someone keeps opening the app at that time.

## Recommendation rules
Recommendations are the product’s core feature. A rules engine checks the hourly forecast against the user’s profile and the region’s thresholds, then turns every match into a sentence written ahead of time. v1 ships 12 scenarios; the full library of 38 is in the 3-pager’s Scenario library tab.

### How the engine works
- Windows: the morning window is 30 minutes either side of the leave time. The return window is an hour either side of the return time. On non-commute days, the whole daytime (7 AM–10 PM) is checked instead.

- Match: each scenario’s trigger is checked against the hourly values in its window. Wording never contradicts the condition shown, so there’s no “sunny” wording during haze, smoke or cloud.

- Filter: scenarios that don’t apply to the user’s ways of travelling are dropped.

- Rank: safety warnings first, then changing the plan, then what to carry or wear, then comfort tips.

- Show: the top 3, each with a one-line reason. With no match, the all-clear line.

How chance is worded:
Chance
 | Wording
 | What the engine advises
 | 
70% or more
 | Likely
 | Change the plan: travel another way or at another time.
 | 
40–69%
 | Possible
 | Carry gear, and show the percentage.
 | 
20–39%
 | Low chance
 | Mention only for bike or walking trips, with the percentage.
 | 
Under 20%
 | Not mentioned
 | Nothing.
 | 

### v1 scenarios
ID
 | Trigger
 | Applies to
 | Priority
 | Message template
 | 
R1
 | Rain 70%+ in the morning window
 | Bike, walk
 | Change the plan
 | Rain is likely {start}–{end} ({chance}%). Take the metro today.
 | 
R2
 | Rain 70%+ in the morning window
 | Car
 | Change the plan
 | Rain {start}–{end} usually slows traffic. Leave 10 minutes early.
 | 
R3
 | Dry morning window, rain 40–69% in the return window
 | Everyone
 | Carry or wear
 | Dry now, but there’s a {chance}% chance of rain around {time} when you head home. Carry an umbrella or raincoat.
 | 
R4
 | Rain starts within 30 minutes after leave time
 | Everyone
 | Change the plan
 | Rain starts around {start}. Leave 10 minutes earlier to stay dry.
 | 
C1
 | Feels-like at or below the region’s “too cold to bike” value in either window
 | Bike
 | Change the plan
 | Feels like {temp} on your ride. Take the metro or car, or wear gloves and warm layers.
 | 
C2
 | Return window 8°C or more colder than the morning window
 | Everyone
 | Carry or wear
 | {temp1} now but {temp2} when you head home. Carry a jacket.
 | 
C3
 | Feels-like at or below the region’s “carry a jacket” value in the morning window
 | Everyone
 | Carry or wear
 | Cold morning, feels like {temp}. Wear a warm jacket.
 | 
H1
 | Feels-like at or above the region’s “extreme heat” value at leave time, cooling within 2 hours
 | Everyone
 | Safety
 | Feels like {temp} until {time}. If you can, leave after {later}, when it drops to {temp2}.
 | 
H2
 | Feels-like at or above the region’s “hot ride” value in either window
 | Bike, walk
 | Carry or wear
 | Hot ride, feels like {temp}. Carry water, or take the metro.
 | 
W1
 | Gusts of 60 km/h or more after 10 PM tonight
 | Everyone
 | Safety
 | Gusts up to {gust} after 10 PM. Avoid going out late tonight.
 | 
W2
 | Gusts of 40 km/h or more in either window
 | Bike
 | Change the plan
 | Strong gusts on your ride ({gust}). Allow extra time or take the metro.
 | 
A2
 | US AQI 151 or higher (unhealthy) in either window
 | Bike, walk
 | Change the plan
 | The air is unhealthy during your commute. Consider the metro or wear a mask.
 | 
Templates are filled with local units and the user’s time format. In v2, A2 kicks in at US AQI 101 for people who say they’re sensitive to pollution.

### Thresholds by region
These are draft values, to be checked with local users after launch.
Threshold (feels like)
 | Canada
 | USA
 | United Kingdom
 | Australia
 | India
 | 
Too cold to bike (C1)
 | −10°C
 | 0°C
 | 2°C
 | 8°C
 | 10°C
 | 
Carry a jacket (C3)
 | 5°C
 | 12°C
 | 12°C
 | 15°C
 | 18°C
 | 
Hot ride (H2)
 | 28°C
 | 32°C
 | 26°C
 | 33°C
 | 38°C
 | 
Extreme heat (H1)
 | 32°C
 | 38°C
 | 30°C
 | 40°C
 | 45°C
 | 
Example: Maya bikes in London and leaves at 8:00. The forecast shows dry mornings, a 55% chance of rain at 18:00 and gusts of 28 mph (45 km/h) at 17:30. The engine matches W2 and R3 and shows: “Strong gusts on your ride home (28 mph): allow extra time or take the metro”, then “55% chance of rain around 6 PM: carry a raincoat.”

## Install experience
Installing matters for this product: installed users return more, iPhone keeps their stored settings, and on iPhone a web app can only send notifications once installed. Each platform installs differently, so the prompt adapts.
Platform and browser
 | How install works
 | What the app shows
 | 
Android: Chrome, Edge, Samsung Internet
 | Browser install event
 | A bottom banner with an Install button that opens the browser’s own install dialog
 | 
Windows, macOS, ChromeOS: Chrome, Edge
 | Browser install event
 | A card in the bottom-right corner: “Install on this computer. It opens in its own window.” with an Install button
 | 
iPhone and iPad: Safari, and Chrome, Edge or Firefox on iOS 16.4+
 | No install event; done from the Share menu
 | A bottom banner: “Tap Share, then Add to Home Screen”, with the Share icon
 | 
macOS Safari 17+
 | No install event; done from the File menu
 | A card: “Choose File, then Add to Dock”
 | 
Firefox on Android
 | No install event; done from the browser menu
 | A bottom banner: “Open the menu, then Install”
 | 
Firefox on desktop
 | Not supported
 | No prompt
 | 
The platform notes above are from memory and need testing on real devices before launch.
When the prompt appears:
- Only after the user has seen their first recommendation, and never in the first 10 seconds.

- At most once per visit.

- Never when the app is already running installed.

- When dismissed, it’s hidden for 7 days.

- A permanent “Install app” item in settings, for people who dismissed it.

Copy: “Install {name}. Get your morning recommendation in one tap.” The laptop version adds “It opens in its own window.”
Manifest: name, short name, start URL, standalone display, theme and background colours, and icons at 192 px, 512 px and maskable. iPhone also needs an Apple touch icon at 180 px.

## Data and API specification
The browser only talks to the app’s own server routes. Those routes call the weather services, cache the results and return one clean response, so no API key ever reaches the browser. The proposed provider is Open-Meteo: it covers hourly forecasts, 10 days, gusts, UV, visibility and air quality, and needs no key for non-commercial use.

### App routes (Next.js route handlers)
Route
 | Purpose
 | Calls
 | Cache
 | 
GET /api/weather?lat=&lon=
 | Forecast and air quality for one place
 | Open-Meteo Forecast and Air Quality
 | 10 minutes per place, with coordinates rounded to 2 decimals (about 1 km)
 | 
GET /api/places?q=
 | City search suggestions
 | Open-Meteo Geocoding
 | 1 day per query
 | 
GET /api/reverse?lat=&lon=
 | City and country for a location
 | A reverse geocoding provider, still to be chosen
 | 1 day per place
 | 
Rounding coordinates also means the server never sees a user’s exact position.

### Forecast request
GET https://api.open-meteo.com/v1/forecast
Parameter
 | Value
 | Notes
 | 
latitude, longitude
 | Rounded to 2 decimals
 | Required
 | 
current
 | temperature_2m, apparent_temperature, relative_humidity_2m, weather_code, wind_speed_10m, wind_gusts_10m, is_day
 | Current conditions card
 | 
hourly
 | temperature_2m, apparent_temperature, precipitation_probability, precipitation, weather_code, wind_gusts_10m, uv_index, visibility, is_day
 | Next 24 hours, and every scenario check
 | 
daily
 | weather_code, temperature_2m_max, temperature_2m_min, precipitation_probability_max, sunrise, sunset, uv_index_max
 | 10-day forecast
 | 
timezone
 | auto
 | Times come back in the place’s local time
 | 
forecast_days
 | 10
 |  | 
Values always come back in metric units and are converted for display.

### Air quality request
GET https://air-quality-api.open-meteo.com/v1/air-quality with latitude, longitude, hourly=us_aqi,pm2_5, timezone=auto and forecast_days=2. The engine uses US AQI categories everywhere in v1. Showing each country’s own scale, such as India’s national AQI or Canada’s AQHI, comes later.

### City search request
GET https://geocoding-api.open-meteo.com/v1/search with name, count=8, language and format=json. Each result gives a name, region, country, country code, latitude and longitude. The country code picks the region’s rules.

### Licensing and keys
- Open-Meteo’s free service is for non-commercial use and asks for attribution. If the product makes money, it needs a paid plan.

- An alternative is WeatherAPI.com, which returns forecast, air quality and official alerts in one call, but its free plan has a shorter forecast range. To be checked before deciding.

- Any key, now or later, lives only in server environment variables, such as WEATHER_API_KEY in .env.local and the hosting provider’s settings. It’s never prefixed NEXT_PUBLIC_, never committed to the repo, and never sent to the browser.

The parameter names above match what worked in the early throwaway prototype, but the air quality and geocoding details still need checking against Open-Meteo’s documentation.

## Data storage and privacy
There are no accounts and no database. A small cookie holds only what the server needs to render the first screen fast. Everything personal stays in the browser’s own storage and is never sent anywhere.
What
 | Where
 | Example
 | Why there
 | 
Place: city, country code, rounded coordinates
 | Cookie place, 1 year
 | London, GB, 51.51, −0.13
 | So the server can load the right forecast before the page appears
 | 
Units
 | Cookie units, 1 year
 | metric
 | So the first screen shows the right units
 | 
First name
 | Browser storage
 | Maya
 | Shown only in the browser; never sent to the server
 | 
Travel modes, leave and return times, commute days
 | Browser storage
 | bike, metro; 08:00, 18:00; Mon–Fri
 | Used by the rules engine in the browser
 | 
Activities and sensitivities (v2)
 | Browser storage
 | running; pollution
 | As above
 | 
Onboarding progress, install prompt snooze date
 | Browser storage
 | done; 2026-12-28
 | Remembers what the user has already seen
 | 
Last forecast and recommendation
 | Browser storage
 | (weather response)
 | Instant display on return, and offline use
 | 
Anonymous analytics ID
 | Browser storage
 | a random value
 | Counts daily active users without knowing who anyone is
 | 
Privacy rules:
- No name, travel habit or exact location is ever sent to the server or to analytics.

- The cookie contains only the place and units. The server reads it to render the page and doesn’t store or log it.

- “Reset my data” in settings deletes the cookies and all browser storage.

- A plain-language privacy note, linked from onboarding and settings, explains the points above.

Known limits:
- Preferences don’t sync between devices. Phone and laptop are set up separately.

- Clearing browser data erases the setup.

- On iPhone, Safari may delete stored data for sites people haven’t used in about 7 days, but installed apps are exempt. That’s another reason to encourage installs.

Whether the cookies and analytics ID need a consent banner in the UK and Canada is still to be confirmed.

## States and error handling
The last good forecast stays on screen during a refresh or after a failure, so the app never goes blank once it has data.
State
 | Trigger
 | What the user sees
 | 
First load, no data
 | First visit after location is set
 | A skeleton of the home screen with a gentle animated sky, then content as it arrives
 | 
Refreshing
 | Return visit, or data older than 15 minutes
 | Saved data shown at once, with a small updating indicator; swaps in fresh data quietly
 | 
Success
 | Forecast received
 | Recommendation card, current conditions, hourly and 10-day forecast
 | 
No recommendation
 | No scenario matches
 | An all-clear line, such as “No weather worries for your commute today.”
 | 
Outside launch regions
 | Country not in the 5 launch countries
 | The forecast, with a note: “Personal advice isn’t available in your region yet.”
 | 
Location denied
 | User declines the browser prompt
 | City search, with a note that location can be turned on later in browser settings
 | 
Location unavailable
 | Timeout after 10 seconds, or no location hardware
 | City search, with “We couldn’t find your location.”
 | 
City not found
 | Search returns nothing
 | “No places found. Check the spelling or try a nearby city.”
 | 
Offline with saved data
 | No connection
 | Saved data with “You’re offline. Showing weather from {time}.”
 | 
Offline, no saved data
 | No connection on first visit
 | “You’re offline. Connect to get your forecast.” with a Try again button
 | 
Weather service error
 | Server route fails or times out after 8 seconds
 | Saved data if any, with “Couldn’t refresh. Showing weather from {time}.” and Try again
 | 
Air quality unavailable
 | Only the air quality call fails
 | Everything else as normal; the air quality tile shows a dash, and A2 is skipped
 | 
Request handling:
- A new search or location change cancels any request still in flight, so an older response can never overwrite a newer one.

- Buttons that start a request are disabled until it finishes.

- Empty searches do nothing, and searches under 2 characters show no suggestions.

- Responses that aren’t valid weather data are treated as a weather service error.

## Non-functional requirements
The app must feel fast and polished on a mid-range phone over a mobile connection, not just on a laptop.
Area
 | Requirement
 | 
Speed
 | Largest contentful paint under 2.5 s, and the recommendation visible within 2.5 s (75th percentile, mobile). Return visits show saved data within 1 s.
 | 
Animations
 | 60 frames per second on mid-range phones. Animations use CSS transforms and opacity, or a lightweight canvas, and pause when the tab is hidden.
 | 
Reduced motion
 | With the reduced-motion setting on, backgrounds are still and transitions are simple fades.
 | 
Responsive
 | Phone (360–767 px): one column. Tablet (768–1023 px): two columns. Laptop (1024 px and up): the recommendation and current conditions side by side, with the forecast below. Works in portrait and landscape.
 | 
Installed app
 | Safe areas respected on notched phones; a standalone window on laptops with no browser bar.
 | 
Accessibility
 | Lighthouse accessibility 90 or higher. Text contrast at least 4.5:1 over every sky background. All controls reachable by keyboard and screen reader. Weather icons have text labels.
 | 
Browsers
 | The latest two versions of Safari (iOS and macOS), Chrome, Edge, Firefox and Samsung Internet.
 | 
Security
 | API keys on the server only. Server routes check their inputs (coordinate ranges, query length) and are rate-limited per visitor. Security headers, including a content security policy, are set.
 | 
Reliability
 | If the weather service fails, saved data is shown (see States). Server route errors are logged without any personal data.
 | 
Localization
 | English at launch. Units and time format follow the region.
 | 

## Analytics
Analytics are anonymous and aggregate. Daily active users are counted with a random ID stored in the browser, which is never linked to a name, location or travel habit. The tool is still to be chosen; a privacy-focused, cookieless one fits best.
Daily active user: a browser that loads the home screen with a forecast on a given day, counted once a day.
Event
 | When it fires
 | Properties (no personal data)
 | Release
 | 
app_open
 | Home screen loads with a forecast
 | installed or browser; region code; returning or new
 | v1
 | 
location_set
 | Location chosen
 | method: location or search
 | v1
 | 
onboarding_step
 | A question is answered or skipped
 | step number; answered or skipped
 | v1
 | 
onboarding_done
 | Onboarding finished
 | questions answered (count)
 | v1
 | 
recommendation_shown
 | Recommendation card shown
 | scenario IDs shown; count
 | v1
 | 
all_clear_shown
 | No scenario matched
 | none
 | v1
 | 
install_prompt_shown
 | Install prompt appears
 | platform type
 | v1
 | 
install_accepted / install_dismissed
 | User responds to the prompt
 | platform type
 | v1
 | 
app_installed
 | Browser reports a completed install
 | platform type
 | v1
 | 
units_changed
 | Units switched
 | new units
 | v1
 | 
chat_question_tapped
 | A chat question is tapped
 | question ID
 | v2
 | 
answer_rated
 | Thumbs up or down
 | scenario IDs; rating
 | v2
 | 
notification_opt_in / notification_opt_out
 | Notification setting changed
 | none
 | v2
 | 
Reports needed from day one: daily active users, DAU ÷ MAU, 7-day and 30-day return, onboarding completion, install rate, and how often each scenario fires by region.

## Design and visual direction
The direction is editorial advice on living skies. The recommendation is set as a big, bold typographic statement over a soft, grainy, animated gradient that reflects the weather, with clean light cards for the data below. The UI and UX must be top-notch: this is how the product stands out in a crowded market.

### What we take from each inspiration
Inspiration
 | What we take
 | Where it shows up
 | 
Warm minimal (Kraków)
 | Warm off-white base, huge condensed temperature numerals, chunky illustrated sun and clouds in orange-red and charcoal
 | Temperature, weather illustrations
 | 
Sky cards (Milan)
 | A top card whose background is the weather itself: a sunny gradient, drifting clouds, raindrops on glass; a rounded sheet over a darker lower area
 | Animated hero backgrounds
 | 
Restrained palette (Prague)
 | Charcoal #1F1F1F, burnt orange #D6672C, off-white #F5F5F5; a soft orange blur; lowercase place names
 | Base palette and tone
 | 
Insight cards (Cuaca)
 | A plain-words insight card above the data; a rain timeline bar chart (“drizzle from 14:00”); a grid of detail tiles; day and night icons per day
 | Recommendation card, rain timeline, detail tiles, 10-day list
 | 
Typographic statement (Aesthetics)
 | The message as giant bold type with one outlined word; grainy gradients; a footer strip with the key time, such as “Be prepared │ 4 PM”
 | The home screen hero
 | 
The typographic inspiration uses profanity. We take its layout and confidence with brand-safe wording. The insight card in the Cuaca design is labelled as AI analysis; ours comes from rules, so it gets a label like “Today’s call”.

### Visual system (proposal)
- Palette: charcoal #1F1F1F for text, warm off-white #F5F3F0 for surfaces, burnt orange #D6672C as the accent.

- Condition gradients: clear day, peach to orange; clear night, indigo to violet; cloudy, soft grey-blue; rain, blue-grey with drops on glass; snow, icy white-blue; extreme heat, deep orange to red; poor air, hazy sepia. Text contrast is checked over every one.

- Typography: one geometric sans throughout. Circe, used in the Prague design, is a paid font; free alternatives such as Outfit or Plus Jakarta Sans are to be compared. An extra-bold weight sets the headline, with one outlined word. A condensed display face, such as Oswald or Bebas Neue, sets big temperature numerals.

- Illustrations: one consistent set of soft 3D-style icons for sun, moon, cloud, rain, snow, thunder, wind and fog.

- Texture: subtle film grain over the gradients.

### Home screen hero (example)
- Statement: “Take the metro today.”, with “metro” outlined.

- Reason: “Rain from 5:40 PM, right when you head home.”

- Footer strip: “Rain starts │ 5:40 PM”.

- Below it: the place, the temperature in large condensed numerals, the condition, and the low and high.

With no recommendation, the statement celebrates the day instead, such as “Clear skies all day. Enjoy it.”

### Tone of voice
Confident, warm and a little witty, like a friend who checked the sky for you. Short sentences, specific times and numbers, never profanity. Personality matters: in our research, reviews mentioning an app’s personality averaged 4.2 stars.

### Laptop layout
The hero statement fills the left 60% of the window over the animated sky. The data sheet sits on the right 40% and scrolls on its own.
Principles:
- Answer first. The recommendation card is the largest, clearest element on the home screen. Data supports it below.

- The sky sets the mood. Full-screen animated backgrounds reflect the condition and the time of day: drifting clouds, falling rain or snow, heat shimmer, a starry night.

- Calm, not busy. Motion is slow and ambient, never distracting. No ads and no clutter, which reviewers of other apps complain about most.

- Readable everywhere. Text stays readable over every background, with frosted cards behind content.

- Feels native when installed. Edge to edge on phones, a clean standalone window on laptops.

Home screen, top to bottom:
- Header: place name (tap to change), settings.

- Greeting: “Morning, Maya.”

- Recommendation hero: the advice as a large typographic statement, with the reason and the key time underneath, plus up to 2 more recommendations.

- Current conditions: large temperature, condition, feels like, high and low.

- Next 24 hours, scrolling sideways.

- Next 10 days, with range bars.

- Detail tiles: wind and gusts, humidity, UV, air quality, sunrise and sunset.

- Footer: data attribution and privacy note.

On laptops, items 3 and 4 sit side by side.
Motion moments: the sky animates in when the app opens; the recommendation card rises in after the forecast loads; numbers count up the first time they appear; the background changes smoothly when the place changes.
Motion details: gradients drift slowly; rain slides down the glass in rain; clouds move in parallax layers; the sun glows gently; the statement’s words rise in one by one. All of it turns off with the reduced-motion setting.
Still open: the final font pair, the illustration source (made in-house or licensed), and the logo, which waits on the name.

## Launch readiness
v1 launches today, 21 December 2026. Everything below has to fit in one day, so the order matters.
Milestones for v1, in order:
- Name chosen, and the PRD signed off.

- App shell, location, forecast and install prompt built.

- Onboarding and the 12 v1 scenarios built.

- Visual polish and animations.

- QA on real devices (checklist below).

- Deploy to production and share the link.

v2 (about a week later): chat, the full scenario library, the remaining onboarding questions, the helpful rating, notifications, regional hazards, and design polish from the inspirations.

### Launch checklist
- Choose the name, and register the domain.

- Choose hosting (Vercel is the natural fit for Next.js) and analytics.

- Add the weather data attribution and the privacy note.

- Check the 12 scenarios against real forecasts in one city per launch country.

- Test install on iPhone Safari, Android Chrome, macOS Chrome and Safari, and Windows Edge.

- Test offline, location denied and city-not-found states.

- Check the speed and accessibility targets with Lighthouse on a phone profile.

- Confirm daily active users are being counted.

- Confirm no API key or secret is in the browser bundle or the repo.

Support and operations: a feedback link in settings opens an email or form. Weather service failures are covered by saved data. Server route errors are monitored through the hosting provider’s logs.
Experimentation: none in v1. Everyone gets the same experience. A/B tests on recommendation wording can follow once there’s enough traffic.

## Risks and mitigations
The biggest risk is credibility: one piece of advice that contradicts what people see outside can cost their trust.
Risk
 | Impact
 | Mitigation
 | 
Advice contradicts the conditions shown, such as “sunny” during smoky haze
 | Users stop trusting the advice
 | Rules check the condition code as well as temperature; QA compares advice with real forecasts in each country; the helpful rating (v2) catches mismatches
 | 
Thresholds feel wrong for a region or city
 | Advice feels irrelevant
 | Draft thresholds per country, personal limits in v2, and tuning from scenario and rating data
 | 
Forecast is wrong
 | Users blame the app
 | Show the chance as a percentage; use “likely” and “possible” honestly; never promise certainty
 | 
Launching in one day
 | Bugs, rough edges
 | A tight v1 scope; saved-data fallbacks; v2 a week later for fixes
 | 
Low install rate on iPhone, where there’s no install button
 | Fewer returning users, data cleared after 7 days
 | Clear Share-menu instructions at the right moment; explain the benefits
 | 
Data provider terms change, or commercial use needs a paid plan
 | Cost or outage
 | Server routes hide the provider, so switching is contained; budget for a paid plan if the product makes money
 | 
Clearing browser data erases a user’s setup
 | Users have to set up again
 | Onboarding is short and optional, with good defaults
 | 
Name conflicts with an existing product
 | Rebrand later
 | Check trademarks in all 5 launch countries before committing
 | 

## Open questions and decisions

### Decisions taken
Decision
 | Choice
 | Trade-off
 | 
Platform
 | Responsive web app (PWA) on Next.js, installable on phones and laptops
 | No app store presence; iPhone installs need the Share menu
 | 
Intelligence
 | No AI; recommendations from rules written ahead of time
 | Predictable and cheap, but every scenario has to be written and maintained
 | 
Chat
 | Tap-only ready-made questions (v2)
 | No free questions, but every question has an answer
 | 
Accounts
 | None; preferences in the browser
 | Strong privacy, but no sync between devices
 | 
Personalization
 | Optional onboarding: name, travel, times (v1); activities, sensitivities (v2)
 | Short onboarding; some advice is generic until answered
 | 
Regions
 | Insights in Canada, USA, India, Australia, UK; forecast only elsewhere
 | Smaller audience for insights at launch
 | 
Main success measure
 | Daily active users, with DAU ÷ MAU
 | Measures habit, not whether advice was followed
 | 
Release plan
 | v1 today, v2 about a week later
 | v1 is deliberately small
 | 
Name
 | Not iWeather
 | See the name check below
 | 

### Descoped from v1
Chat, the full scenario library, outdoor activity planning, sensitivities, notifications, the helpful rating, regional hazards, live traffic, radar, and local air quality scales.

### Name check
All 10 suggested names were checked on 21 December 2026 against the US App Store, a web search and .com and .app domains. Trademark registers haven’t been searched yet.
Name
 | .com
 | What already exists
 | Verdict
 | 
Forecasto
 | Taken; getforecasto.com unregistered; forecasto.app, .io and .co have no DNS records
 | No app or company found; similar names: ForeCasta (an iPhone weather app), SkyCasto (a weather app) and Foreca (a forecasting company)
 | Chosen
 | 
Doorstep Sky
 | doorstepsky.com unregistered
 | No app or product found
 | Clear
 | 
OK Outside
 | okoutside.com unregistered
 | No app with this name; “Outside” is a large outdoor-media brand
 | Clear, with mild brand proximity
 | 
Brollyday
 | brollyday.com unregistered
 | No app found; “Brolly” is an insurance app
 | Clear
 | 
Skywisely
 | skywisely.com unregistered
 | No app found
 | Clear
 | 
Nimbus Nudge
 | nimbusnudge.com unregistered
 | No app found
 | Clear
 | 
Forewise
 | Taken; getforewise.com and useforewise.com unregistered
 | No app or company found
 | Clear, with a get- domain
 | 
SkyNudge
 | Taken; getskynudge.com unregistered
 | No app found
 | Clear, with a get- domain
 | 
Skycue
 | Taken
 | A SkyCue weather app, and a hackathon PWA that turns forecasts into advice
 | Taken
 | 
Leavewell, Daycast, Stepout
 | Taken
 | Existing apps, including DayCast Weather
 | Taken
 | 
Heads Up, Nudge, Clearday, Brisk, Go Time
 | Taken
 | Many existing apps
 | Taken
 | 
Domain status comes from whois on 21 December 2026 and should be confirmed at a registrar, since a name can be held back as premium. Of 96 new ideas checked, 76 had their .com taken. Other unregistered ones, such as HeySkies, Okayout and SkyDecide, were weaker fits.

### Open questions
- Final name, then a trademark check in all 5 launch countries.

- Business value and how the product might make money.

- Weather provider: Open-Meteo (proposed) or WeatherAPI.com.

- Reverse geocoding provider for turning a location into a city and country.

- Analytics tool, and whether a consent banner is needed in the UK and Canada.

- Design inspirations, brand colours and typography.

- Regional thresholds, to be checked with local users.

","complete":true},"frame":{"slug":"46d1d13a-ea65-46da-8228-1a29385a32cd","url":"https://claude.ai/artifact/9kDY7umqACUEBiqtB4iLj6","artifactUrl":"https://claude.ai/artifact/9kDY7umqACUEBiqtB4iLj6"},"guide":"topic.figure"}

This doc takes suggestions. Rewording what is already here ("tighten", "improve", "review", "clean up", "this is clunky") → lay the changes in the doc as suggestions: guide( items = ["topic.index"] ) and guide( items = ["topic.suggestions"] ) first, each its own call (some clients cut a long result). Small fixes met on the way (a typo) go in as suggestions with them, and by default so does whatever else the same message asks for (new text, a delete, a move: saved plainly beside suggestions it shows no mark, and is missed), unless they want a part saved directly or it cannot be suggested. The same when asked to suggest, propose or mark up, when the person wants to look before it goes in, and for a question that invites changes ("Any suggestions?", "What would you change?"): suggestions in the doc on this reply, not a list in chat and not comments. An ask for only an exact fix (a typo, a stated fact), new content, a delete or a move → a suggestion if the newest viewer context whose `artifact` is this doc has `"suggesting":true` (even if another doc's came after it; of a comment sent to you, its own words alone count), else save the edit as usual. Saved as usual too: in a doc you made in this chat, a rewrite of the whole doc, when told to edit directly, and on a scheduled task's run (no earlier viewer context counts there). While the person is in Suggesting mode, lay it as a suggestion. Asked to change words where a suggestion of yours still waits → the new wording is a suggestion too, also in Editing, unless told to edit directly: change that suggestion, or withdraw it and lay a new one (topic.suggestions). The person tells you in chat to go ahead with suggestions you laid on an earlier reply ("go ahead", "do the second one") → accept the ones they mean (topic.suggestions), rather than write the change again. Any other question about the doc → answer in chat.

A caption belongs with its picture or chart in one `figure` block. If the task adds, changes or removes a caption, or deletes, replaces or moves a picture or chart that has one, fetch guide `topic.figure` first: it teaches the calls.