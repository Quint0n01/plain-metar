# Chapter 3: Live Data

Your decoder works, but it's been reading the same report since Chapter 1. In this chapter the report becomes real: you fetch it on the server, check it, and decide how long it stays fresh.

## In this chapter…

Here are the topics we'll cover:

- Why the browser can't fetch this itself, and why that's fine
- How to check data from outside with Zod, before you trust it
- Results with a `status`, instead of errors that get lost
- How to choose cache times for something that gets old
- How to test code that uses the network, without a network

---

## Before you start: notes from your Chapter 2 review

PR #2 is merged. All 55 tests pass, and your decoder is correct.

One spelling mistake: in `metar/decode-temperature.ts` the helper is called `toCelcius`, and it should be `toCelsius`. It works, because you wrote it the same way everywhere. Put your cursor on the name, press `F2`, and type the right one: VS Code changes all three places. You can do that on this chapter's branch.

---

## Where the weather comes from

The reports are public, at `aviationweather.gov`, from the American weather service. Open this in your browser:

https://aviationweather.gov/api/data/metar?ids=FAOR&format=json

You get a list with one report. These are the parts we need:

```json
[
  {
    "icaoId": "FAOR",
    "rawOb": "METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 NOSIG",
    "name": "Johannesburg/Tambo Intl, NP, ZA"
  }
]
```

There are more fields, and some of them are decoded already. We leave those alone, because decoding is what we're here for.

Three things about this service decide how we use it:

| What it does | What we do |
|---|---|
| It doesn't allow requests from other websites in the browser (no CORS) | Fetch on the server. In Next.js that's where your components run anyway |
| It allows 100 requests per minute, and may block you if you ask more | Cache every report |
| For an airport that it doesn't know, it answers `204` with nothing in it | Handle that case ourselves. `response.json()` would crash on it |

## Step 1: Branch and install

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git switch -c chapter-03-live-data
```
```powershell
pnpm add zod server-only
```

You know both from your portfolio. Zod checks data while the program runs. `server-only` stops the build if a file ends up in the browser by accident.

## Step 2: Fetch a report

**/app/lib/weather.ts**
```ts
import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";

const responseSchema = z.array(
  z.object({
    rawOb: z.string().min(1),
    name: z.string(),
  }),
);

export type ReportResult =
  | { status: "found"; name: string; report: string }
  | { status: "unknown" }
  | { status: "unavailable" };

/** The latest report of an airport, for example "FAOR". */
export async function getReport(station: string): Promise<ReportResult> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });

  try {
    // The service sometimes doesn't answer. A second try nearly always works.
    const response = await askService(station).catch(() => askService(station));

    if (response.status === 204) return { status: "unknown" };
    if (!response.ok) throw new Error(`Weather: status ${response.status}`);

    const [latest] = responseSchema.parse(await response.json());
    if (!latest) return { status: "unknown" };

    return { status: "found", name: latest.name, report: latest.rawOb };
  } catch (error) {
    console.error(`Couldn't load the report of ${station}:`, error);
    return { status: "unavailable" };
  }
}

function askService(station: string): Promise<Response> {
  const query = new URLSearchParams({ ids: station, format: "json" });

  return fetch(`https://aviationweather.gov/api/data/metar?${query}`, {
    headers: { "User-Agent": "plain-metar" },
    signal: AbortSignal.timeout(3000),
  });
}
```

### Three results, not two

You've seen this shape in Chapter 2: a discriminated union, with `status` instead of `kind`. The difference between the last two matters to a visitor:

- **`unknown`**: "We asked, and there's no report." Trying again won't help.
- **`unavailable`**: "We couldn't ask." Try again in a minute.

With `null` for both, your page couldn't tell them apart.

### Why Zod?

TypeScript checks your code, and then it's gone. It can't check what a server in another country sends you tomorrow. Without Zod, `await response.json()` is `any`: TypeScript believes whatever you say about it.

The schema only names what you use. If the service adds a field, nothing happens. If it renames `rawOb`, `parse` throws an error, and you get `unavailable` and a clear line in your log.

### The two extra options, and a second try

- **`User-Agent`**: the service asks for a name, so that it doesn't mistake you for a bad robot. Don't put your email address in it.
- **`AbortSignal.timeout(3000)`**: give up after 3 seconds. Without it, a slow service makes your page slow too.
- **`.catch(() => askService(station))`**: if the first request fails, ask once more. I measured this service: most answers came within 0.6 seconds, but 5 of 24 took more than 5 seconds, or never came. Without a second try, your visitors would see "doesn't answer" far too often.

One extra try is enough. If you keep asking a service that's in trouble, you make its trouble worse.

## Step 3: How long is weather fresh?

In your portfolio you chose a ready-made profile, like `cacheLife("hours")`. Next.js even names weather as an example for that one. For us it's wrong. Look at what the numbers mean:

| | `revalidate` | `expire` |
|---|---|---|
| Meaning | After this time, the next visitor **still gets the old version**, and a new one is made in the background | After this time without visitors, the next one **waits** for a new version |
| `"hours"` | 1 hour | 1 day |
| `"minutes"` | 1 minute | 1 hour |
| **Ours** | 1 minute | 5 minutes |

Imagine a quiet site, with a visitor at 9:00 and the next at 9:50. With `"minutes"`, the second one gets the report of 9:00, because it hasn't expired yet. For a list of blog posts that's perfect. For weather, 50 minutes is a lot: a storm can arrive in that time.

With `expire: 300`, nobody gets a copy that we fetched more than five minutes ago. The price is that the first visitor after a quiet time waits a moment.

> **Added later:** that's true for the *report*, but on Vercel it turned out not to be true for a *page* with the report in it. You'll find out, and solve it, in [Chapter 5, Step 8](05-launch.md).

> **Why not even shorter?** Below 5 minutes, Next.js no longer puts the result in the prerendered page. Then every visit has to wait for it. 300 seconds is exactly on the edge.

An airport usually sends a report every 30 or 60 minutes, so the *report* can still be older than that. That's why the time of the report is on the page.

## Step 4: A component for a report

The list from your home page moves into its own component. In Chapter 4 you'll use it on other pages as well.

**/app/components/report.tsx**
```tsx
import { getReport } from "@/app/lib/weather";
import { decodeReport } from "@/metar/decode-report";
import { describeDecoded } from "@/metar/describe";

export async function Report({ station }: { station: string }) {
  const result = await getReport(station);

  if (result.status !== "found") {
    return (
      <section className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold">{station}</h2>
        <p>
          {result.status === "unknown"
            ? "There's no recent report for this airport."
            : "The weather service doesn't answer. Please try again in a minute."}
        </p>
      </section>
    );
  }

  const { groups } = decodeReport(result.report);

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">
        {station}{" "}
        <span className="block text-base font-normal text-foreground/70">
          {result.name}
        </span>
      </h2>
      <p className="font-mono text-sm">{result.report}</p>
      <dl className="divide-y divide-current/15 border-y border-current/15">
        {groups.map(({ group, decoded }, index) => (
          <div key={index} className="flex flex-col gap-1 py-3 sm:flex-row">
            <dt className="w-32 shrink-0 font-mono text-sm sm:leading-6">
              {group}
            </dt>
            <dd className={decoded ? "" : "text-foreground/70"}>
              {decoded ? describeDecoded(decoded) : "Not decoded yet"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
```

After the first `return`, TypeScript knows that `status` must be `"found"`. So `result.report` exists below it, and above it, it doesn't. Try to use it in the first part, and you get an error.

**/app/page.tsx**
```tsx
import { Report } from "@/app/components/report";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-10 px-6 py-16">
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Plain METAR
        </h1>
        <p className="text-lg">
          Airport weather reports, in words you can read.
        </p>
      </header>
      <Report station="FAOR" />
    </main>
  );
}
```

**Terminal**
```powershell
pnpm dev
```

That's the weather in Johannesburg right now. Compare the time with the clock: the report is in UTC, and South Africa is two hours ahead.

Your report may have groups that the example never had, such as clouds. They say "Not decoded yet", as they should.

## Step 5: What does the build say?

**Terminal**
```powershell
pnpm build
```

Look at the line of your home page:

```
Route (app)      Revalidate  Expire
┌ ○ /                    1m      5m
```

The page is still `○ (Static)`. Next.js fetched the report **during the build** and put it in the HTML. Your visitors don't wait for the weather service, and the page keeps itself fresh with your two numbers.

### Now take the cache away

Put `//` in front of `"use cache";` and in front of the `cacheLife` line in `weather.ts`, and build again. It fails, and that's the best thing about Cache Components: Next.js sees data without a decision, and asks you to make one. You know the choices from your portfolio: cache it, or put it in `<Suspense>`.

Take the `//` out again.

### And if the service is down?

Change the address in `weather.ts` to `https://aviationweather.invalid/…`, and build once more. The build **passes**, with "Couldn't load the report of FAOR" in the output. The page shows the friendly message, and tries again after a minute.

That matters, because your checks on GitHub build this site too. A problem at the weather service shouldn't stop you from merging. Change the address back.

## Step 6: Test it without a network

A test that needs the real service is slow, and it fails when *they* have a problem. So you replace `fetch`, and decide yourself what the service says.

`server-only` stops your tests as well, so you replace it with nothing, as in your portfolio:

**/tests/unit/setup.ts**
```ts
import { vi } from "vitest";

vi.mock("server-only", () => ({}));
```

**/vitest.config.mts**
```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    setupFiles: ["tests/unit/setup.ts"],
  },
});
```

**/tests/unit/weather.test.ts**
```ts
import { beforeEach, describe, expect, test, vi } from "vitest";
import { getReport } from "@/app/lib/weather";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getReport", () => {
  test("gives the name and the report", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        { icaoId: "FAOR", name: "Johannesburg", rawOb: "METAR FAOR 291600Z" },
      ]),
    );

    expect(await getReport("FAOR")).toEqual({
      status: "found",
      name: "Johannesburg",
      report: "METAR FAOR 291600Z",
    });
  });

  test("asks for the right airport", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await getReport("FACT");

    expect(fetchMock.mock.calls[0]?.[0]).toContain("ids=FACT");
  });

  test("an empty answer means that there's no report", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    expect(await getReport("ZZZZ")).toEqual({ status: "unknown" });
  });

  test("an error at the service is something else than no report", async () => {
    fetchMock.mockResolvedValue(new Response("Oops", { status: 500 }));

    expect(await getReport("FAOR")).toEqual({ status: "unavailable" });
  });

  test("asks a second time when the first request gets no answer", async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    expect(await getReport("ZZZZ")).toEqual({ status: "unknown" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("survives when the service can't be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    expect(await getReport("FAOR")).toEqual({ status: "unavailable" });
  });
});
```

- **`vi.stubGlobal`** replaces something that exists everywhere, like `fetch`. **`vi.mock`** replaces a module that you import.
- **`cacheLife`** only works inside Next.js, so here it does nothing. `"use cache"` doesn't need anything: without Next.js, it's just a line of text.
- **`console.error`** is silent here. The errors are on purpose, and they'd make your test output hard to read.

> **What isn't tested here?** The caching itself. That's Next.js's work, and you saw it in the build. You test **your** decisions.

---

## Practice: Two more airports

### 1. Cape Town and Durban

Show `FAOR`, `FACT` and `FALE` on the home page. Then add `ZZZZ` for a moment, and see what happens to the others.

Before you try it: do the three requests wait for each other?

### 2. The test that's missing

What if the service changes its format, and `rawOb` is called something else? You've read what should happen. Write a test that proves it.

> **Hints:**
> - An array and `map` are enough. This time, an airport code is a good `key`.
> - `Response.json([...])` takes any object, also a wrong one.

<details>
<summary><strong>Reveal the solution</strong></summary>

**/app/page.tsx**
```tsx
import { Report } from "@/app/components/report";

const stations = ["FAOR", "FACT", "FALE"];

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-10 px-6 py-16">
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Plain METAR
        </h1>
        <p className="text-lg">
          Airport weather reports, in words you can read.
        </p>
      </header>
      {stations.map((station) => (
        <Report key={station} station={station} />
      ))}
    </main>
  );
}
```

**They don't wait for each other.** Each `<Report>` fetches its own data, and React starts all three at once. If you'd written three `await`s below each other in `Home`, the second would wait for the first.

`ZZZZ` shows "There's no recent report for this airport", and the others don't notice. That's what a result with a `status` gives you: a problem stays where it belongs.

**/tests/unit/weather.test.ts** (part)
```ts
  test("doesn't trust an answer with a different shape", async () => {
    fetchMock.mockResolvedValue(
      Response.json([{ name: "Johannesburg", raw: "METAR FAOR 291600Z" }]),
    );

    expect(await getReport("FAOR")).toEqual({ status: "unavailable" });
  });
```

</details>

---

## Quiz

**1. TypeScript knows the type of everything in your project. Why do you still need Zod here?**

<details><summary>Answer</summary>

TypeScript only checks your own code, before it runs. What the weather service sends arrives while it runs. Zod looks at the real data.

</details>

**2. Your cache has `revalidate: 60` and `expire: 300`. There was a visitor at 9:00, and the next one comes at 9:03. What does the second one see?**

<details><summary>Answer</summary>

The version of 9:00, immediately. It's older than 60 seconds, so Next.js makes a new one in the background, for the visitor after that. At 9:06 it would have expired, and the visitor would wait for a new one.

</details>

**3. What's the difference between `unknown` and `unavailable`, for somebody who visits your site?**

<details><summary>Answer</summary>

With `unknown`, there's no report for that airport, and trying again doesn't help. With `unavailable`, something is broken for the moment, and trying again does.

</details>

**4. Why does the build pass when the weather service is down?**

<details><summary>Answer</summary>

Because `getReport` catches the error and returns `unavailable`. That's a normal result, which the page can show. If the error reached Next.js, the build would stop.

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
pnpm build
```

Before moving on, make sure that:

- [ ] The home page shows the current weather of three airports
- [ ] The build shows `1m` and `5m` for `/`
- [ ] 62 tests pass in 9 files, with the practice included
- [ ] `"use cache"` and the right address are back in `weather.ts`
- [ ] The helper is called `toCelsius`

**Terminal**
```powershell
git add -A
```
```powershell
git commit -m "Chapter 3: Live weather reports, checked and cached"
```
```powershell
git push -u origin chapter-03-live-data
```

Open a pull request, wait for the green check, read your own diff, and merge it.

---

## You've completed Chapter 3

Your site shows real weather, it knows when that weather is too old, and it stays up when somebody else's service goes down.

When it's merged, tell me **"Chapter 3 done"**.

### Next up: Chapter 4, The Pages

Every airport gets its own address, like `/FAOR`, and visitors can search for one. That means text that strangers type, so you'll check it before you use it.

### Recommended reading

- [Next.js docs: `cacheLife`](https://nextjs.org/docs/app/api-reference/functions/cacheLife)
- [Next.js docs: `use cache`](https://nextjs.org/docs/app/api-reference/directives/use-cache)
- [Vitest: Mocking](https://vitest.dev/guide/mocking)
- [The weather service's own documentation](https://aviationweather.gov/data/api/)
