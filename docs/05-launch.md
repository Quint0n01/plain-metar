# Chapter 5: Launch

Your site works, on your computer. In this chapter a real browser clicks through it on every push, it gets a README and a licence, and you put it on the internet.

## In this chapter…

Here are the topics we'll cover:

- How to test a site that depends on somebody else's service
- Browser tests and accessibility checks, on your computer and on GitHub
- What a repository needs before you show it to people
- How to put it on Vercel, and hold back a release when a test fails
- How to limit what one visitor can ask
- A card on your portfolio

---

## Before you start: notes from your Chapter 4 review

PR #4 is merged, and the code of your site is right. Two notes:

**Four tests never run.** You have 77 tests, and the chapter said 81. `open-station.test.ts` is in `tests/`, and Vitest only looks in `tests/unit/`. It's the second time that a test was skipped without a word, so in Step 1 you'll move the file **and** make sure that it can't happen again.

**The capitals in the search field** come from the class `uppercase`, which I forgot to explain. It only changes how the text looks: the value is still what you typed.

---

## Step 1: Branch, and find the lost tests

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git switch -c chapter-05-launch
```
```powershell
git mv tests/open-station.test.ts tests/unit/open-station.test.ts
```

Now let Vitest look in **all** folders below `tests`. The browser tests that you'll write end in `.spec.ts`, so it won't touch those:

**/vitest.config.mts**
```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/**/*.test.ts"],
    setupFiles: ["tests/unit/setup.ts"],
  },
});
```

**Terminal**
```powershell
pnpm test run
```

81 tests, in 12 files.

## Step 2: A weather service of your own

A browser test opens your real site. But what does it expect? The wind in Johannesburg changes every hour, and sometimes the service doesn't answer.

In your unit tests you replaced `fetch`. That doesn't work here: the browser is one program, your site is another, and the request is made by the site. So you replace the **service**: a tiny server that always gives the same answers.

For that, the address has to come from outside. Change two pieces of `weather.ts`. Put this below the imports:

**/app/lib/weather.ts** (part)
```ts
// The browser tests use their own weather service.
const serviceUrl =
  process.env.WEATHER_URL ?? "https://aviationweather.gov/api/data/metar";
```

And use it at the bottom:

**/app/lib/weather.ts** (part)
```ts
function askService(station: string): Promise<Response> {
  const query = new URLSearchParams({ ids: station, format: "json" });

  return fetch(`${serviceUrl}?${query}`, {
    headers: { "User-Agent": "plain-metar" },
    signal: AbortSignal.timeout(3000),
  });
}
```

You never set `WEATHER_URL` yourself. Without it, everything works as before.

**/tests/e2e/fake-weather.mts**
```ts
import { createServer } from "node:http";

const reports: Record<string, { name: string; rawOb: string }> = {
  FAOR: {
    name: "Johannesburg/Tambo Intl, NP, ZA",
    rawOb: "METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 NOSIG",
  },
  ENGM: {
    name: "Oslo/Gardermoen Arpt, AK, NO",
    rawOb: "METAR ENGM 291550Z 17003KT 110V210 CAVOK M02/M05 Q0992 NOSIG",
  },
};

createServer((request, response) => {
  const url = new URL(request.url ?? "/", "http://localhost");
  const station = url.searchParams.get("ids") ?? "";
  const report = reports[station];

  if (station === "DOWN") {
    response.writeHead(500).end();
  } else if (report) {
    response.setHeader("Content-Type", "application/json");
    response.end(JSON.stringify([report]));
  } else {
    response.writeHead(204).end();
  }
}).listen(3101);
```

It behaves like the real one: a list with a report, or `204` with nothing. And `DOWN` is an "airport" where the service is always broken. You can't order that from the real service.

Node 24 runs TypeScript files directly, so it needs no extra tools. The `m` in `.mts` tells Node that the file uses `import`.

## Step 3: The browser tests

Stop `pnpm dev` first. Next.js can work together with Playwright, so pnpm puts it in a new folder, and a running dev server gets confused by that.

**Terminal**
```powershell
pnpm add -D @playwright/test @axe-core/playwright
```
```powershell
pnpm exec playwright install chromium
```

**/playwright.config.ts**
```ts
import { defineConfig, devices } from "@playwright/test";

const siteUrl = "http://localhost:3100";
const weatherUrl = "http://localhost:3101";
const isCI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    ...devices["Desktop Chrome"],
    baseURL: siteUrl,
    trace: "on-first-retry",
  },
  webServer: [
    {
      command: "node tests/e2e/fake-weather.mts",
      url: weatherUrl,
    },
    {
      command: "pnpm build && pnpm start --port 3100",
      url: siteUrl,
      timeout: 180_000,
      env: { WEATHER_URL: weatherUrl },
    },
  ],
});
```

Two servers instead of one. The order matters: your build already asks for the weather of six airports, so the fake service has to be there first.

**/tests/e2e/airports.spec.ts**
```ts
import { expect, test, type Page } from "@playwright/test";

async function search(page: Page, text: string) {
  await page.goto("/");
  await page.getByLabel("Airport code").fill(text);
  await page.getByRole("button", { name: "Show weather" }).click();
}

test("finds an airport, also with small letters", async ({ page }) => {
  await search(page, "faor");

  await expect(page).toHaveURL("/FAOR");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Johannesburg",
  );
  await expect(
    page.getByText("Wind from the north-west (310°) at 9 knots"),
  ).toBeVisible();
});

test("explains what's wrong with a search", async ({ page }) => {
  await search(page, "Paris");

  await expect(page).toHaveURL("/");
  await expect(page.getByText(/^An airport code has four/)).toBeVisible();
});

test("an address with small letters goes to the right page", async ({
  page,
}) => {
  await page.goto("/engm");

  await expect(page).toHaveURL("/ENGM");
  await expect(
    page.getByText("-2 °C, with a dew point of -5 °C"),
  ).toBeVisible();
});

test("says so when there's no report", async ({ page }) => {
  await page.goto("/ZZZZ");

  await expect(
    page.getByRole("heading", { name: "No report found" }),
  ).toBeVisible();
});

test("says so when the weather service is broken", async ({ page }) => {
  await page.goto("/DOWN");

  await expect(
    page.getByText("The weather service doesn't answer."),
  ).toBeVisible();
});
```

**/tests/e2e/accessibility.spec.ts**
```ts
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const colorScheme of ["light", "dark"] as const) {
  for (const path of ["/", "/FAOR", "/ZZZZ"]) {
    test(`${path} is accessible in ${colorScheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme });
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).analyze();
      const problems = violations.flatMap(({ id, nodes }) =>
        nodes.map((node) => `${id}: ${node.html}`),
      );
      expect(problems).toEqual([]);
    });
  }
}
```

Add the script to `package.json`, below `test`:

**/package.json** (part)
```json
    "test": "vitest",
    "test:e2e": "playwright test"
```

Playwright writes reports. Git and ESLint shouldn't look at them. Add this at the bottom of `.gitignore`:

**/.gitignore** (part)
```
# playwright
/playwright-report/
/test-results/
```

And two lines to the list in `eslint.config.mjs`:

**/eslint.config.mjs** (part)
```js
    "next-env.d.ts",
    "playwright-report/**",
    "test-results/**",
```

**Terminal**
```powershell
pnpm test:e2e
```

11 tests pass: 5 for the airports, and 6 for accessibility.

## Step 4: The same on GitHub

**/.github/workflows/checks.yml**
```yaml
name: Checks

on:
  pull_request:
  push:
    branches: [main]

concurrency:
  group: checks-${{ github.ref }}
  cancel-in-progress: true

jobs:
  checks:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@v7

      - uses: pnpm/action-setup@v6

      - uses: actions/setup-node@v7
        with:
          node-version-file: package.json
          cache: pnpm

      - run: pnpm install --frozen-lockfile
      - run: pnpm lint
      - run: pnpm format:check
      - run: pnpm typecheck
      - run: pnpm test

  e2e:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    steps:
      - uses: actions/checkout@v7

      - uses: pnpm/action-setup@v6

      - uses: actions/setup-node@v7
        with:
          node-version-file: package.json
          cache: pnpm

      - run: pnpm install --frozen-lockfile
      - run: pnpm exec playwright install --with-deps --only-shell chromium
      - run: pnpm test:e2e

      - uses: actions/upload-artifact@v7
        if: failure()
        with:
          name: playwright-report
          path: playwright-report
          retention-days: 7
```

`pnpm build` is gone from the first job, because the second one builds the site anyway.

## Step 5: What people see first

Somebody who opens your repository looks for ten seconds. A picture, one sentence, and how to run it: that's what the README is for.

First the picture. Start the site with `pnpm dev`, and run this in a second terminal:

**Terminal**
```powershell
pnpm exec playwright screenshot --viewport-size=1200,675 --color-scheme=dark http://localhost:3000/FAOR docs/plain-metar.png
```

Open the picture. No report, or an ugly moment? Run it again.

**/README.md**
````md
# Plain METAR

Airport weather reports, in words you can read.

![The weather in Johannesburg, with the meaning of every group](docs/plain-metar.png)

Airports publish their weather as one line, called a METAR: `31009KT CAVOK 23/17 Q1024`. This site turns it into "Wind from the north-west (310°) at 9 knots".

> **Not for flight planning.** I made this to learn from. It isn't an official source of weather information.

## How it works

- **`metar/`** is the decoder: plain TypeScript, without any framework. It reads the time, wind, temperature and pressure. What it doesn't know, it says.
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
````

Without a licence, nobody may use your code, even when they can read it. MIT says: do what you like, but keep my name in it, and don't blame me.

**/LICENSE**
```
MIT License

Copyright (c) 2026 Quinton van Vuuren

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

---

## Practice: Can your tests fail?

### 1. A test for `JNB`

In Chapter 4 you gave airline codes their own message. Write a browser test for it.

### 2. Break it

A test that can't fail is worth nothing. Do these one at a time, run `pnpm test:e2e`, and put it back:

1. In `report.tsx`, change `text-foreground/70` to `text-foreground/30` in the `<dd>`
2. Take the `<label>` out of the search form
3. In `proxy.ts`, change the `matcher` to `"/off"`, so that it never runs

Guess first: which tests fail?

<details>
<summary><strong>Reveal the solution</strong></summary>

**/tests/e2e/airports.spec.ts** (part)
```ts
test("recognises an airline code", async ({ page }) => {
  await search(page, "jnb");

  await expect(page.getByText(/^JNB looks like an airline code/)).toBeVisible();
});
```

1. **The color:** `/FAOR` fails in light and in dark mode, with `color-contrast`. "Not decoded yet" is too hard to read.
2. **The label:** the tests that search fail, because they look for the field by its label. So would somebody with a screen reader. axe says nothing: the placeholder counts as a name for it, although a placeholder disappears when you type. That's why you need both kinds of tests.
3. **The proxy:** only "an address with small letters" fails. The search box makes its own capitals.

</details>

---

## Checkpoint

**Terminal**
```powershell
pnpm format
```
```powershell
pnpm lint
```
```powershell
pnpm typecheck
```
```powershell
pnpm test run
```
```powershell
pnpm test:e2e
```

- [ ] 81 unit tests pass in 12 files
- [ ] 12 browser tests pass, with the practice included
- [ ] Everything that you broke is back
- [ ] The README shows your picture

**Terminal**
```powershell
git add -A
```
```powershell
git commit -m "Chapter 5: Browser tests, README and licence"
```
```powershell
git push -u origin chapter-05-launch
```

Open a pull request. This time there are **two** checks, `checks` and `e2e`. Wait for both, and merge.

---

## Step 6: Put it on Vercel

1. In Vercel, choose **Add New… → Project**. If `plain-metar` isn't in the list, choose **Adjust GitHub App Permissions** and add only this repository
2. Choose **Import**. Vercel sees that it's Next.js, so leave the settings alone
3. Under **Environment Variables**, add `ENABLE_EXPERIMENTAL_COREPACK` with the value `1`, as on your portfolio. Then Vercel uses exactly your version of pnpm
4. Choose **Deploy**

There's nothing secret in this project, so that's the only variable.

### Hold back a release when a test fails

1. **Settings → Build and Deployment → Deployment Checks → Add Checks → GitHub**
2. Select **`checks`** and **`e2e`**, and choose **Add**

### An address of your own

I'd use a part of your own domain: `metar.quintonvanvuuren.co.za`. It looks better than `….vercel.app`, it costs nothing, and it shows that it's yours.

1. **Settings → Domains → Add**, and enter `metar.quintonvanvuuren.co.za`
2. Vercel shows one **CNAME** record
3. At GoDaddy, open the **DNS** of your domain and add that record. In **Name**, enter only `metar`

Your portfolio and your email aren't touched, because this is a new name.

## Step 7: One visitor can't ask for everything

In Chapter 4 we left one question open: somebody could try all airport codes, one after the other. On the free plan, Vercel has [one rate limiting rule per project](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting):

1. Open **Firewall → Add New**, choose a rule, and name it `Limit per visitor`
2. **If** the **Request Path** does **not** start with `/_next`
3. **Then** choose **Rate Limit**: a **Time Window** of 60 seconds, a **Request Limit** of 60, and the key **IP**
4. Leave the action on **Too Many Requests (429)**
5. **Save Rule → Review Changes → Publish**

60 is a lot for a person, and too little to go through a million codes. One visit to your home page is already 6 requests in my test, because Next.js gets the airports that you can see in advance. That's why it isn't 10.

> **It's a limit, not a wall.** Somebody with many computers gets around it. Then the worst case is that the weather service blocks us for a while, and your site says that it doesn't answer. You've tested that message.

## Step 8: Does it work out there?

Your computer isn't Vercel. It runs Linux, it keeps saved pages somewhere else, and I couldn't test that for you. So check it, with your own address:

**Terminal**
```powershell
curl.exe -sI https://metar.quintonvanvuuren.co.za/egll
```

| Check | What you should see |
|---|---|
| `/egll` | `307`, and `location: /EGLL` |
| `/FAOR` | The same report as on [aviationweather.gov](https://aviationweather.gov/data/metar/?ids=FAOR) |
| `/FAOR` and `/ENGM` again, after an hour or more | A newer time. Then you know that the page doesn't get stuck |
| `/ZZZZ` | "No report found" |
| The **Logs** in Vercel | No long list of "Couldn't load the report" |

The third one is the most important. A weather site that stops refreshing looks fine, and is wrong.

### It got stuck

That check found two mistakes in my design. All tests passed, and on our own computers everything was right:

- **Oslo never refreshed.** Vercel kept the copy from the first visit. After 37 minutes it was still there
- **New York started with an old report.** After a quiet time, the first visitor got the copy from the build. After a quiet week, that could be a week old

Both have the same cause: the weather was saved **in the page**, and somebody else's computer decides how long a page is kept. So take it out. The page asks at every visit, and only the report is kept for a moment, by your own `getReport`.

Next.js puts everything in the saved page that it can know in advance. `connection()` says: wait here for a real visitor.

**/app/components/report.tsx** (part)
```tsx
import { notFound } from "next/navigation";
import { connection } from "next/server";
```

```tsx
export async function Report({ station }: { station: string }) {
  // Ask at every visit. A saved page could show old weather.
  await connection();
  const result = await getReport(station);
```

`<Suspense>` shows something in the meantime. The rest of the page is still ready in advance:

**/app/[station]/page.tsx** (part)
```tsx
import { Suspense } from "react";
```

```tsx
      <Suspense fallback={<p role="status">Asking for the latest report…</p>}>
        <Report station={station} />
      </Suspense>
```

The price: you see that text more often, and an unknown airport always has status `200`, because the page is already on its way when we find out.

> **The lesson:** tests on your own computer can't tell you how somebody else's computer saves things. Measure it where your visitors are.

## Step 9: Open it up

Your repository is still private. Before you change that:

- **The history.** Everything you ever committed becomes public, also what you've deleted since. There are no secrets in this project, and all commits have your GitHub address
- **The chapters** in `docs` become public as well. I think that's a plus: they show how you work

Then: **Settings → General → Danger Zone → Change repository visibility**.

On the page of the repository, choose the gear next to **About**. Add one sentence, your address, and a few topics: `metar`, `aviation`, `nextjs`, `typescript`.

And give it a version:

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git tag -a v1.0.0 -m "First version"
```
```powershell
git push origin v1.0.0
```

## Step 10: A card on your portfolio

This part is in your **other** project:

**Terminal**
```powershell
cd C:\Dev\web\personal_website
```
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git switch -c add-plain-metar
```

In `content/projects.ts`, add this below `personal-website`:

```ts
  {
    slug: "plain-metar",
    title: "Plain METAR",
    summary:
      "Airport weather reports in words you can read, with a tested decoder in plain TypeScript.",
    role: "Developer",
    company: null,
    status: "live",
    platforms: ["web"],
    tags: ["Next.js", "TypeScript", "Zod", "Vitest", "Playwright"],
    links: {
      website: "https://metar.quintonvanvuuren.co.za",
      repo: "https://github.com/Quint0n01/plain-metar",
    },
    published: true,
  },
```

Is the repository still private? Then leave `repo` out.

And give it a drawn cover, in `app/components/project-cover.tsx`, below `"personal-website"`. All these icons are imported already:

```ts
  "plain-metar": [
    Wind,
    CloudSun,
    Plane,
    Gauge,
    TowerControl,
    Compass,
    Globe,
    Code,
    Terminal,
    MapPin,
  ],
```

Run the checks of that project, and open a PR. The page of the project is in your sitemap by itself, so your browser tests check it too.

**A case study** makes it complete. Only you can write it, because only you know the answers. A few sentences each:

1. Why this project?
2. What was the hardest part?
3. What did you decide, and what did you leave out?
4. What would you do differently now?

Give me rough answers in any form, and I'll help you turn them into text.

---

## Quiz

**1. Why can't your browser tests replace `fetch`, like your unit tests do?**

<details><summary>Answer</summary>

A unit test runs in the same program as your code. A browser test looks at the site from outside, and the request is made by the server of the site. So you replace what's on the other end: the service.

</details>

**2. What do you lose by testing with a fake service?**

<details><summary>Answer</summary>

You don't notice when the real one changes. That's what Zod is for: then you see it in the logs, and visitors get a clear message instead of nonsense.

</details>

**3. Vercel holds back your release until `e2e` passes. What do visitors see in the meantime?**

<details><summary>Answer</summary>

The previous version. If the test fails, it simply stays.

</details>

**4. You find a wrong wind on the live site. What do you do first?**

<details><summary>Answer</summary>

Copy the report, and write a unit test with it that fails. Then fix the decoder. The bug can never come back without you noticing.

</details>

---

## You've completed the course

You started with one line that nobody can read. Now there's a site that explains it, with a decoder that you built yourself, 93 tests, and an answer for everything that can go wrong.

When it's online, tell me **"Chapter 5 done"** with the address. I'll check the live site, and review the last PR.

### What could come next

- **Clouds and visibility.** Look at your own site: every "Not decoded yet" is an idea
- **The decoder as a package on npm.** It has no imports from Next.js, so it's ready to move
- **Forecasts.** They're called TAF, and they have the same kind of groups
- **Search by name**, so that people can type "Cape Town"

### Recommended reading

- [Playwright: Web server](https://playwright.dev/docs/test-webserver)
- [Vercel docs: Deployment Checks](https://vercel.com/docs/deployment-checks)
- [Vercel docs: Rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)
- [Choose a licence](https://choosealicense.com)
