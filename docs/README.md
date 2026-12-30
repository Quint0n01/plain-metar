# Learn Next.js by Building Plain METAR

Airports publish their weather as one cryptic line, called a METAR. In this course you build a site that turns that line into words, with **Next.js 16** and TypeScript, from an empty folder to a live site.

It's the second course. The first one built a portfolio, and this one uses what you learned there. New here is the **decoder**: a piece of plain TypeScript that you design, test and could publish on its own.

> **Not for flight planning.** This is a project to learn from, and not an official source of weather information.

## What we'll be building

You open `/FAOR`, and see the latest report from Johannesburg with its meaning next to it:

| Group | Meaning |
|---|---|
| `291600Z` | Reported on day 29 at 16:00 UTC |
| `31009KT` | Wind from the north-west (310°) at 9 knots |
| `23/17` | 23 °C, with a dew point of 17 °C |
| `Q1024` | Pressure of 1024 hPa |

- **A decoder** for time, wind, visibility, weather, clouds, temperature and pressure, and what's going to change in the next two hours. What it doesn't know, it says: "Not decoded yet"
- **Live reports** from airports all over the world, fetched on the server
- **A page per airport**, and a search box to find it

**Not in it yet:** forecasts for a whole day (TAF), remarks, a map, a package on npm, a database or accounts.

## Overview

Here are the things you'll learn about in this course:

- **Test-driven development:** How to write the tests first, and let them guide the code.
- **Parsing:** How to read text with regular expressions, and what to do with text you don't recognise.
- **Types that help you:** How to use discriminated unions, and let the compiler find what you forgot.
- **Data from outside:** How to check what a service sends you, and what to do when it's down.
- **Caching:** How to choose cache times for something that gets old quickly.
- **Dynamic routes:** How to build a page for every airport, and handle addresses that don't exist.
- **Shipping:** How to test in a real browser, write a README, and put the site online.

## System requirements

- Node.js 24
- pnpm 12 or later
- Git, and a GitHub account (repo: `Quint0n01/plain-metar`)

## How each chapter works

1. **In this chapter…** lists the topics.
2. **Explanations first, then code.** Every code block has its file path above it. **(part)** means that you only change that piece of the file.
3. **Practice** is your turn. Try it before you open **Reveal the solution**.
4. **Quiz** is a quick check, with the answers folded away.
5. **Checkpoint** lists what should be working, with the number of tests. Count them: a test that never runs looks the same as a test that passes.
6. **What's next** and **Recommended reading** close the chapter.

**Rules of the road**

- **You type the code.** That's how it sticks.
- **One branch per chapter, one PR per chapter.** Name branches `chapter-NN-short-name`, and merge when the checkpoint passes.
- **When you finish a chapter, say "Chapter N done".** Then comes a review, and the next chapter. Chapters are written one at a time on purpose, and tested in a separate copy first.

## Chapters

| # | Chapter | You'll learn |
|---|---------|--------------|
| 1 | [Setup](01-setup.md) | A new app with Cache Components, `noUncheckedIndexedAccess`, Vitest from the start, checks on GitHub, the first function of the decoder |
| 2 | [The Decoder](02-the-decoder.md) | Regular expressions, the two zeros of JavaScript, discriminated unions, a `switch` that the compiler guards, saying "I don't know" |
| 3 | [Live Data](03-live-data.md) | Fetching on the server, Zod for data from outside, results with a `status`, your own `cacheLife` times, testing without a network |
| 4 | [The Pages](04-the-pages.md) | A dynamic route for every airport, pages made on demand, `proxy.ts` as a signpost, a search box with a Server Action, 404, loading and errors |
| 5 | [Launch](05-launch.md) | Browser tests with a fake weather service, accessibility, a README and a licence, Vercel, a limit per visitor, a card on your portfolio |
| 6 | [Codes from Your Ticket](06-airline-codes.md) | Searching by airline codes such as `JNB`, a script that makes and checks a data file, unclear data, keeping a big list on the server |
| 7 | [Clouds and Visibility](07-clouds-and-visibility.md) | Extending a decoder safely, numbers with a secret meaning, `match` instead of `split`, `Map` and `Record`, comparing with a second source |
| 8 | [Rain, Snow and Fog](08-rain-snow-and-fog.md) | Reading a small language with a grammar, `as const`, type guards, `Intl.ListFormat`, tests that stay green for the wrong reason |
| 9 | [What's Going to Change](09-coming-changes.md) | Changing the shape of your data, errors as a to-do list, filling lists while you read, splitting a component |

## Decisions log

| Decision | Choice | Why |
|----------|--------|-----|
| Framework | Next.js 16, App Router, Cache Components on from the start | The weather service can't be called from a browser, so we need a server. Every part of a page gets a freshness that we chose |
| The decoder | Plain TypeScript in `metar/`, with no imports from Next.js or React | Easy to test, and it can become a package later without taking it apart |
| Unknown groups | `null` in the data, and "Not decoded yet" on the page | A missing piece is annoying, but a wrong wind is worse. Nothing of a report is hidden |
| Special numbers | `9999` becomes "10 km or more" in the decoder, not on the page | Nobody who uses the decoder has to know the tricks of the format |
| Weather codes | Read piece by piece, and `null` when one piece is unknown | Anything can be combined, so a list is never complete. Half an answer looks like a whole one |
| Clear skies | One kind with four reasons | "No clouds" from a person isn't the same as "no clouds detected" by a machine |
| Decoded groups | A discriminated union on `kind`, and a `switch` without a `default` | Add a kind, and the compiler shows what else has to change |
| Units | The decoder keeps the unit of the report (knots or m/s, hPa or inHg) | It says what's in the report. Converting is a choice of the page |
| After `TEMPO` and `BECMG` | Decoded, but apart from the weather now | A storm that may come should never look like a storm that's there |
| After `RMK` | Shown together, and not decoded | In remarks, words can mean anything |
| Indexes | `noUncheckedIndexedAccess` | You never know how many groups a report has |
| Source of the reports | `aviationweather.gov`, without a key | Public, worldwide, and it gives the original text. At most 100 requests per minute |
| Freshness | `cacheLife({ revalidate: 60, expire: 300 })` | Nobody gets a report that we fetched more than 5 minutes ago. The ready-made profiles allow an hour or more |
| Weather in the page | Never saved: `connection()` and `<Suspense>` around the report | Vercel kept some pages for good, and showed others from the build. Only the report is cached, by our own rule |
| When the service is slow | Give up after 3 seconds, and ask once more | It usually answers within a second, but sometimes not at all. More tries would only add to its trouble |
| When the service fails | `unknown` and `unavailable` are different results, and neither stops the build | A visitor knows if trying again helps, and somebody else's problem doesn't block a merge |
| Airport pages | The frame of six popular ones during the build, the rest at the first visit | There are thousands, and nobody needs them all |
| Airport codes | One rule, `parseStation`, for the address, the proxy and the search box | Nobody has to use the search box, so every way in needs the check |
| Airline codes | A list in Git, made by `pnpm update:codes` from the weather service's own stations | It hardly ever changes, and it works when the service doesn't |
| Airline codes with two airports | Left out, and known mistakes corrected by hand in the script | The weather of the wrong airport looks exactly like a right answer |
| Small letters | `proxy.ts` redirects `/faor` to `/FAOR` | A redirect inside the page is saved with the page, and on Windows both names are the same file: an endless loop |
| Testing | Vitest in `tests/unit`, with a fake `fetch` | Fast, and it never depends on the weather service |
| Browser tests | Playwright, with a small fake weather service on port 3101 | The real weather changes every hour, and you can't ask the real service to break |
| Limit per visitor | One rule in Vercel's firewall: 60 requests per minute | Nobody can go through all airport codes and get us blocked. It needs no code or database |
| Formatting | Prettier with the Tailwind plugin, LF line endings | The same as the portfolio |
| Warning | "Not for flight planning" in the layout | It's on every page, including the ones that don't exist yet |

## Reference

| Page | What's in it |
|------|--------------|
| [Data API](https://aviationweather.gov/data/api/) | The documentation of the weather service |
| [METAR on Wikipedia](https://en.wikipedia.org/wiki/METAR) | What the groups mean, with examples |
