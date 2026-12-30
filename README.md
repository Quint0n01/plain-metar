# Plain METAR

Airport weather reports, in words you can read.

![The weather in Johannesburg, with the meaning of every group](docs/plain-metar.png)

Airports publish their weather as one line, called a METAR: `31009KT CAVOK 23/17 Q1024`. This site turns it into "Wind from the north-west (310°) at 9 knots".

> **Not for flight planning.** I made this to learn from. It isn't an official source of weather information.

## How it works

- **`metar/`** is the decoder: plain TypeScript, without any framework. It reads the time, wind, visibility, weather, clouds, temperature and pressure, and what's going to change in the next two hours. What it doesn't know, it says.
- **`app/`** is the site, made with Next.js. It gets the reports from [aviationweather.gov](https://aviationweather.gov/data/api/), checks them with Zod, and keeps them for at most five minutes.
- **`tests/`** has unit tests for the decoder and the decisions around it, and browser tests with a fake weather service.

## Run it

You need Node.js 24 and pnpm.

```bash
pnpm install
pnpm dev
```

## Test it

```bash
pnpm test
pnpm exec playwright install chromium
pnpm test:e2e
```

## How it was made

I built this one chapter at a time, following a course that was written for this project. The chapters, and the reasons for every choice, are in [docs](docs/README.md).

## Licence

[MIT](LICENSE)
