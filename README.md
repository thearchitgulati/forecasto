<p><img src="public/brand/mark.svg" alt="Forecasto logo" width="88"></p>

# Forecasto

### Weather, turned into decisions.

Built by [Archit Gulati](https://www.thearchitgulati.com).

Most weather apps tell you the weather. Forecasto tells you **what it changes for you**: whether to leave earlier, what to wear, when to walk the dog, and what is coming that could upset your plans. When nothing needs saying, it says nothing.

It is an installable web app for phones and computers. **No account, and no AI:** advice comes from written rules applied to the live forecast, so it cannot make things up.

**Try it:** https://forecasto-three.vercel.app

| What matters now | Ask Forecasto | Today in detail |
|---|---|---|
| ![Home screen leading with heavy rain and strong winds tomorrow](docs/images/home.jpg) | ![Assistant answering follow-up questions about tomorrow](docs/images/ask.jpg) | ![Weather tiles with a daylight bar](docs/images/detail.jpg) |

*Screenshots show a made-up user and a live forecast.*

## Features

- **Advice for your trips:** built around when you leave and return, and how you travel
- **Alerts that earn their place:** a notification before you set off, only when the weather changes your plan
- **Local risks:** fog, snow, ice, heat, strong winds and poor air, with seasonal advice for 18 cities shown only when the live forecast supports it
- **Ask Forecasto:** tap a question and get an answer that stays on the day you are talking about
- **Activities:** a good time to run, cycle or walk the dog
- **Personal:** say if cold, heat, rain or poor air bothers you more
- **Installable:** add it to your home screen or dock

Advice is available in India, the United States, Canada, the United Kingdom and Australia.

## Quick start

1. Open [forecasto-three.vercel.app](https://forecasto-three.vercel.app) on your phone.
2. Pick your place and tell it how and when you travel.
3. Add it to your home screen, and turn on alerts if you want them.

## Privacy

Your name, habits and times stay in your browser. The server receives places rounded to about 1 km. Only if you turn on alerts is a small record kept so you can be messaged; turning them off deletes it. Usage is counted anonymously. The app's "Your privacy" screen has the full list.

## Please note

Forecasto is **not an official weather warning service**. Forecasts can be wrong, and road conditions are not read at all. For severe weather, follow your national weather service and local authorities.

## Run your own

You need Node.js 22 or newer. No API keys are needed for the core app.

```bash
git clone https://github.com/thearchitgulati/forecasto.git
```

```bash
cd forecasto && npm install && npm run dev
```

Then open http://localhost:3000. Alerts and deployment are covered in the [self-hosting guide](docs/self-hosting.md).

## Documentation

| Guide | What's in it |
|---|---|
| [Self-hosting](docs/self-hosting.md) | Settings, alerts, the scheduler, deploying |
| [Architecture](docs/architecture.md) | How the code is laid out |
| [Product specs](docs/PRD.md) | The original spec, then [alerts](docs/PRD-v2.md), [assistant and more](docs/PRD-v3.md), [activities](docs/PRD-v3-activities.md) and [city risks](docs/PRD-city-risks.md) |

## Stack

Next.js 16 · React 19 · TypeScript · Vitest · Web Push · Upstash Redis (alerts only) · Vercel

## Contributing

Issues and pull requests are welcome. Before opening a pull request, run:

```bash
npm run lint && npm test && npm run build
```

## Data

- Weather and air quality: [Open-Meteo](https://open-meteo.com) (CC BY 4.0). Its free tier is for non-commercial use only.
- Place names: © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors, through Nominatim.

## License

MIT, see [LICENSE](LICENSE).
