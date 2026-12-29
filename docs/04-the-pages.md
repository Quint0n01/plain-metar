# Chapter 4: The Pages

Your home page shows three airports, and there are thousands. In this chapter every airport gets its own address, like `/FAOR`, and visitors can search for one. That means text that strangers type, in a search box and in the address bar.

## In this chapter…

Here are the topics we'll cover:

- One page for every airport, with a **dynamic route**
- Which pages to make during the build, and what happens with the rest
- How to check an airport code in **one** place, for the address and for the search box
- `proxy.ts`, and why a redirect inside a page can go wrong
- What a visitor sees while waiting, when nothing is found, and when something breaks

---

## Before you start: notes from your Chapter 3 review

PR #3 is merged. Your code is the same as the version I tested, including the second try and the right spelling of `toCelsius`. All 62 tests pass. There's nothing to fix.

---

## Step 1: Branch

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git switch -c chapter-04-the-pages
```

Keep `pnpm test` running in a second terminal.

## Step 2: What's an airport code?

Four characters: a letter, and then three letters or digits. Digits happen at small airfields, such as `K1V4`. People type spaces and small letters, and that's fine. Everything else isn't a code.

The tests first:

**/tests/unit/parse-station.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { parseStation } from "@/metar/parse-station";

describe("parseStation", () => {
  test.each([
    ["FAOR", "FAOR"],
    ["faor", "FAOR"],
    ["  Fact ", "FACT"],
    ["k1v4", "K1V4"],
  ])("%j becomes %s", (text, expected) => {
    expect(parseStation(text)).toBe(expected);
  });

  test.each(["", "JNB", "FAORX", "1ABC", "FA R", "FAOR,FACT", "../x"])(
    "%j isn't an airport code",
    (text) => {
      expect(parseStation(text)).toBeNull();
    },
  );
});
```

Look at `FAOR,FACT`. The weather service accepts a list like that, so without this check a visitor could ask for a hundred airports through your page.

**/metar/parse-station.ts**
```ts
/** Turns " faor " into "FAOR", or gives null if it can't be an airport code. */
export function parseStation(text: string): string | null {
  const station = text.trim().toUpperCase();
  return /^[A-Z][A-Z0-9]{3}$/.test(station) ? station : null;
}
```

It says that something **looks like** a code. Whether the airport exists, only the weather service knows.

## Step 3: A page for every airport

First a list of airports that many people look for:

**/app/lib/stations.ts**
```ts
export const popularStations = [
  { code: "FAOR", name: "Johannesburg" },
  { code: "FACT", name: "Cape Town" },
  { code: "FALE", name: "Durban" },
  { code: "EGLL", name: "London Heathrow" },
  { code: "KJFK", name: "New York JFK" },
  { code: "RJTT", name: "Tokyo Haneda" },
];
```

**/app/[station]/page.tsx**
```tsx
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Report } from "@/app/components/report";
import { popularStations } from "@/app/lib/stations";
import { parseStation } from "@/metar/parse-station";

export function generateStaticParams() {
  return popularStations.map(({ code }) => ({ station: code }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[station]">): Promise<Metadata> {
  const { station } = await params;
  return { title: `${station} | Plain METAR` };
}

export default async function StationPage({ params }: PageProps<"/[station]">) {
  const { station } = await params;
  if (parseStation(station) !== station) notFound();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-6 py-16">
      <Link href="/" className="underline underline-offset-4">
        Search another airport
      </Link>
      <Report station={station} />
    </main>
  );
}
```

`generateStaticParams` works as it did for the projects on your portfolio, with one difference: there the list was complete, and here it isn't. The six popular airports are made during the build. **Any other airport is made when the first visitor asks for it**, and then saved, with the same cache times.

### No report is a 404

`<Report>` handled `unknown` with a message. Now that an airport has its own address, "there's nothing here" is what a 404 is for. Change the top of the file, and turn the `<h2>` into the `<h1>` of the page:

**/app/components/report.tsx**
```tsx
import { notFound } from "next/navigation";
import { getReport } from "@/app/lib/weather";
import { decodeReport } from "@/metar/decode-report";
import { describeDecoded } from "@/metar/describe";

export async function Report({ station }: { station: string }) {
  const result = await getReport(station);

  if (result.status === "unknown") notFound();

  if (result.status === "unavailable") {
    return (
      <section className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold tracking-tight">{station}</h1>
        <p>
          The weather service doesn&apos;t answer. Please try again in a minute.
        </p>
      </section>
    );
  }

  const { groups } = decodeReport(result.report);

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-4xl font-bold tracking-tight">
        {station}{" "}
        <span className="block text-base font-normal tracking-normal text-foreground/70">
          {result.name}
        </span>
      </h1>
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

`notFound()` never returns: it stops the component. TypeScript knows that, so after those two checks only `"found"` is left.

## Step 4: Nothing found, waiting, and broken

Three files, for three moments. You know them from your portfolio.

**/app/not-found.tsx**
```tsx
import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">No report found</h1>
      <p>
        Airport codes have four characters, such as FAOR for Johannesburg. Is
        yours right? Then this airport has no recent report. Some small airports
        don&apos;t send one at night.
      </p>
      <Link href="/" className="underline underline-offset-4">
        Search another airport
      </Link>
    </main>
  );
}
```

**/app/[station]/loading.tsx**
```tsx
export default function Loading() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-6 py-16">
      <p role="status">Asking for the latest report…</p>
    </main>
  );
}
```

**/app/error.tsx**
```tsx
"use client";

import { useEffect } from "react";

type ErrorProps = {
  error: unknown;
  retry: () => void;
};

export default function ErrorPage({ error, retry }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center gap-4 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">
        Something went wrong
      </h1>
      <p>This page hit an unexpected problem.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-md border border-current px-4 py-2 font-medium"
      >
        Try again
      </button>
    </main>
  );
}
```

A slow weather service never gets as far as `error.tsx`, because `getReport` handles that. This page is for the mistakes that we didn't think of.

### The first visitor and the second

Build it, start it, and ask twice for an airport that doesn't exist:

**Terminal**
```powershell
pnpm build
```
```powershell
pnpm start
```

In a second terminal:

**Terminal**
```powershell
curl.exe -s -o NUL -w "%{http_code}" http://localhost:3000/ZZZZ
```
```powershell
curl.exe -s -o NUL -w "%{http_code}" http://localhost:3000/ZZZZ
```

The first says `200`, and the second `404`. Is that a bug?

No. For the first visitor, Next.js immediately sends the loading page, and a status always goes out first. By the time we know that there's no report, it's too late to change it. The visitor does see "No report found", and Next.js adds `noindex`, so that search engines skip the page. For the second visitor the answer is saved already, so the status is right from the start.

And it isn't saved forever. When the airport sends a report again, the page comes back by itself, about a minute later.

### Are the pages still fresh?

The build doesn't show `1m` and `5m` for these pages any more. I didn't trust that, so I checked what the server says:

**Terminal**
```powershell
curl.exe -sI http://localhost:3000/FAOR
```

Look for `Cache-Control: s-maxage=60, stale-while-revalidate=240`. That's your 1 minute, and 60 + 240 is your 5 minutes. The table only leaves it out. When you're not sure what a cache does, ask the server.

> **Added later:** this is right on your own computer, but Vercel does it differently. In [Chapter 5, Step 8](05-launch.md) you'll take the weather out of the saved page. After that, `/ZZZZ` always says `200`, with `noindex`.

## Step 5: Small letters

Open http://localhost:3000/egll. It says that nothing was found, because `egll` isn't `EGLL`. People will type it like that, so send them to the right address.

The obvious place is the page itself: `redirect("/EGLL")`. **I tried that, and it breaks on Windows.** Next.js saves a page in a file with its name. For Windows, `egll` and `EGLL` are the same file. So after one visit to `/egll`, the saved answer of `/EGLL` was "go to `/EGLL`", for ever.

A redirect doesn't need a page at all. `proxy.ts` runs before Next.js looks at pages or saved files:

**/proxy.ts**
```ts
import { type NextRequest, NextResponse } from "next/server";
import { parseStation } from "@/metar/parse-station";

export function proxy(request: NextRequest) {
  const text = request.nextUrl.pathname.slice(1);
  const station = parseStation(text);

  if (station && station !== text) {
    return NextResponse.redirect(new URL(`/${station}`, request.url));
  }
}

export const config = {
  matcher: "/:station",
};
```

On your portfolio, the proxy guarded the admin pages. Here it's a signpost. If it returns nothing, the request simply goes on.

`matcher` says for which addresses it runs: everything with one part, so not for the scripts and styles in `/_next/…`.

**/tests/unit/proxy.test.ts**
```ts
import { NextRequest } from "next/server";
import { expect, test } from "vitest";
import { proxy } from "@/proxy";

function redirectOf(path: string) {
  const response = proxy(new NextRequest(`https://example.com${path}`));
  return response?.headers.get("location");
}

test("sends small letters to the right address", () => {
  expect(redirectOf("/egll")).toBe("https://example.com/EGLL");
});

test.each(["/", "/EGLL", "/favicon.ico"])("leaves %s alone", (path) => {
  expect(redirectOf(path)).toBeUndefined();
});
```

The second test matters most. If `/EGLL` were redirected too, you'd have your endless loop back.

## Step 6: The search box

A Server Action checks the code, and either sends the visitor on or says what's wrong:

**/app/actions.ts**
```ts
"use server";

import { redirect } from "next/navigation";
import { parseStation } from "@/metar/parse-station";

export type SearchState = {
  text: string;
  error: string | null;
};

export async function openStation(
  _previous: SearchState,
  formData: FormData,
): Promise<SearchState> {
  const text = String(formData.get("station") ?? "");
  const station = parseStation(text);

  if (!station) {
    return {
      text,
      error: "An airport code has four characters, such as FAOR.",
    };
  }

  redirect(`/${station}`);
}
```

**/app/components/station-search.tsx**
```tsx
"use client";

import { useActionState } from "react";
import { openStation } from "@/app/actions";

export function StationSearch() {
  const [state, action, pending] = useActionState(openStation, {
    text: "",
    error: null,
  });

  return (
    <form action={action} className="flex flex-col gap-2">
      <label htmlFor="station" className="font-medium">
        Airport code
      </label>
      <div className="flex gap-2">
        <input
          id="station"
          name="station"
          defaultValue={state.text}
          placeholder="FAOR"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-invalid={state.error !== null}
          aria-describedby={state.error ? "station-error" : undefined}
          className="min-w-0 flex-1 rounded-md border border-current/50 bg-transparent px-3 py-2 font-mono uppercase placeholder:text-foreground/60"
        />
        <button
          type="submit"
          disabled={pending}
          className="rounded-md bg-foreground px-4 py-2 font-medium text-background disabled:opacity-60"
        >
          {pending ? "Opening…" : "Show weather"}
        </button>
      </div>
      {state.error && (
        <p id="station-error" role="alert" className="text-sm">
          {state.error}
        </p>
      )}
    </form>
  );
}
```

It's the pattern of your contact form, in small. `parseStation` is now used in three places, the page, the proxy and here, and the rule is written down once.

**/app/page.tsx**
```tsx
import Link from "next/link";
import { StationSearch } from "@/app/components/station-search";
import { popularStations } from "@/app/lib/stations";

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
      <StationSearch />
      <nav aria-labelledby="popular" className="flex flex-col gap-3">
        <h2 id="popular" className="font-medium">
          Or choose one
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {popularStations.map(({ code, name }) => (
            <li key={code}>
              <Link
                href={`/${code}`}
                className="flex justify-between gap-4 rounded-md border border-current/20 px-4 py-3 hover:border-current"
              >
                {name}
                <span className="font-mono text-sm">{code}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
```

And the test of its decisions. In a test there's no page to go to, so `redirect` is replaced:

**/tests/unit/open-station.test.ts**
```ts
import { redirect } from "next/navigation";
import { beforeEach, expect, test, vi } from "vitest";
import { openStation } from "@/app/actions";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

beforeEach(() => {
  vi.mocked(redirect).mockClear();
});

function search(text: string) {
  const formData = new FormData();
  formData.set("station", text);
  return openStation({ text: "", error: null }, formData);
}

test("opens the page of an airport", async () => {
  await search(" faor ");

  expect(redirect).toHaveBeenCalledWith("/FAOR");
});

test("explains what's wrong, and keeps what was typed", async () => {
  const state = await search("Paris");

  expect(redirect).not.toHaveBeenCalled();
  expect(state.text).toBe("Paris");
  expect(state.error).toContain("four characters");
});
```

**Terminal**
```powershell
pnpm dev
```

Search for `egll`, for `ZZZZ`, and for `Paris`.

## What can a stranger do with this?

Always ask that when you let people choose what your server does. Here, everybody can make your site ask the weather service for something:

- **Not for anything they like.** Only four characters get through, and never an address or a list.
- **Not all the time for the same airport.** That answer is saved for a minute.
- **But they can try all the codes**, one after the other. The service allows 100 requests per minute, and may block us if we ask more.

For a small site that's an acceptable risk, and it's better to know about it than to be surprised. In Chapter 5 we'll look at what Vercel can do about it.

---

## Practice: The code on your ticket

Most people know `JNB`, not `FAOR`. That's the airline code: three letters, on every ticket. Weather reports use the other one.

When somebody types three letters, say something that helps:

> JNB looks like an airline code. Weather reports use a code of four characters, such as FAOR.

1. Write the test first, in `open-station.test.ts`
2. It should work for `jnb` as well, and show it in capitals
3. `Paris` and `1a` still get the old message

> **Hint:** `/^[A-Z]{3}$/`, on text that you've cleaned up in the same way as in `parseStation`.

<details>
<summary><strong>Reveal the solution</strong></summary>

**/tests/unit/open-station.test.ts** (part)
```ts
test("recognises the airline code on a ticket", async () => {
  const state = await search(" jnb ");

  expect(redirect).not.toHaveBeenCalled();
  expect(state.error).toMatch(/^JNB looks like an airline code/);
});

test("doesn't call everything an airline code", async () => {
  expect((await search("1a")).error).toContain("four characters, such as");
  expect((await search("1a")).error).not.toContain("airline");
});
```

**/app/actions.ts**
```ts
"use server";

import { redirect } from "next/navigation";
import { parseStation } from "@/metar/parse-station";

export type SearchState = {
  text: string;
  error: string | null;
};

export async function openStation(
  _previous: SearchState,
  formData: FormData,
): Promise<SearchState> {
  const text = String(formData.get("station") ?? "");
  const station = parseStation(text);

  if (!station) return { text, error: explain(text) };

  redirect(`/${station}`);
}

function explain(text: string): string {
  const code = text.trim().toUpperCase();

  return /^[A-Z]{3}$/.test(code)
    ? `${code} looks like an airline code. Weather reports use a code of four characters, such as FAOR.`
    : "An airport code has four characters, such as FAOR.";
}
```

**Why isn't `explain` exported?** In a file with `"use server"`, everything you export becomes something that the browser can call. Keep helpers private.

**Why not translate `JNB` to `FAOR`?** That needs a list of all airports. It would be a nice next version, but a good message costs almost nothing.

</details>

---

## Quiz

**1. `generateStaticParams` gives six airports. What happens when somebody opens `/ENGM`?**

<details><summary>Answer</summary>

Next.js makes the page at that moment, and saves it. The first visitor sees the loading text for a moment, and the next one gets the saved page, until it's too old.

</details>

**2. Why does the first visit to `/ZZZZ` have status 200?**

<details><summary>Answer</summary>

Because Next.js sends the loading page before it knows the answer, and a status can't be changed after it's been sent. `noindex` tells search engines to skip the page.

</details>

**3. The search box checks the code already. Why does the page check it again?**

<details><summary>Answer</summary>

Because nobody has to use your search box. An address can be typed, shared or made up, so every way in needs the check.

</details>

**4. What would happen without `station !== text` in the proxy?**

<details><summary>Answer</summary>

`/EGLL` would be sent to `/EGLL`, again and again, until the browser gives up. That's why there's a test for it.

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

- [ ] `/FAOR` and `/ENGM` show the weather, and the tab shows the code
- [ ] `/egll` goes to `/EGLL`
- [ ] `/ZZZZ` and `/hello` say "No report found"
- [ ] The search box explains what's wrong with `Paris` and with `JNB`
- [ ] 81 tests pass in 12 files, with the practice included

**Terminal**
```powershell
git add -A
```
```powershell
git commit -m "Chapter 4: A page for every airport, and a search box"
```
```powershell
git push -u origin chapter-04-the-pages
```

Open a pull request, wait for the green check, read your own diff, and merge it.

---

## You've completed Chapter 4

Your site works for every airport in the world, with an address that you can share, and a clear answer when there's nothing to show.

When it's merged, tell me **"Chapter 4 done"**.

### Next up: Chapter 5, Launch

A browser test that clicks through it all, a README with a picture, a licence, and a place on the internet.

### Recommended reading

- [Next.js docs: Dynamic routes](https://nextjs.org/docs/app/api-reference/file-conventions/dynamic-routes)
- [Next.js docs: `proxy.ts`](https://nextjs.org/docs/app/api-reference/file-conventions/proxy)
- [Next.js docs: `notFound`](https://nextjs.org/docs/app/api-reference/functions/not-found)
- [Wikipedia: ICAO airport codes](https://en.wikipedia.org/wiki/ICAO_airport_code)
