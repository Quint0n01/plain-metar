# Chapter 6: Codes from Your Ticket

Pilots say `FAOR`. Everybody else says `JNB`, because that's what's on their ticket. In this chapter your search box understands both.

## In this chapter…

Here are the topics we'll cover:

- Two kinds of airport codes, and why you can't calculate one from the other
- When to keep data in your project, and when to ask for it every time
- A script that makes a data file, and refuses to save nonsense
- What to do when the data has two answers
- How to keep a big file away from your visitors' browsers

---

## Before you start: notes from your Chapter 5 review

Everything is merged, and the site shows the right weather. One thing changes in this chapter: until now, `JNB` gave a friendly error. That was your practice in Chapter 4. Its text and its two tests make place for something better.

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
git switch -c chapter-06-airline-codes
```

## Step 2: Where does the list come from?

| | Made by | Characters | Johannesburg | Used for |
|---|---|---|---|---|
| **ICAO code** | The aviation organisation of the UN | 4 | `FAOR` | Weather, flight plans |
| **IATA code** | The organisation of the airlines | 3 | `JNB` | Tickets, luggage |

In America it looks as if there's a rule: `JFK` is `KJFK`. But `LHR` is `EGLL`, and `HND` is `RJTT`. So you need a list.

The weather service has one, with all its stations. It's a file of 2 MB, and it hardly ever changes. You have two choices:

| | Ask the service at every search | Keep the list in your project |
|---|---|---|
| Always up to date | Yes | Only when you update it |
| Works when the service is slow | No | Yes |
| Speed | A request per search | Immediately |
| You can see what changed | No | Yes, in Git |

The weather changes every half hour, but Johannesburg has been `JNB` for a very long time. **So the weather is asked for, and the list is kept.**

## Step 3: A script that makes the list

You don't type thousands of codes, and you don't copy them by hand either. A script does it, so you can do it again next year:

**/scripts/update-airline-codes.mts**
```ts
import { mkdir, writeFile } from "node:fs/promises";
import { gunzipSync } from "node:zlib";
import { z } from "zod";

const source = "https://aviationweather.gov/data/cache/stations.cache.json.gz";

// Missing or outdated in the list, and checked by hand.
const corrections = {
  BSL: "LFSB", // Basel
  LUN: "FLKK", // Lusaka
  NAT: "SBSG", // Natal, the new airport
  NBJ: "FNBJ", // Luanda, the new airport
  NLA: "FLSK", // Ndola, the new airport
  RMO: "LUKK", // Chișinău
  ZQN: "NZQN", // Queenstown
};

const stationsSchema = z.array(
  z.object({
    icaoId: z.string().nullable(),
    iataId: z.string().nullable(),
    siteType: z.array(z.string()),
  }),
);

const response = await fetch(source, {
  headers: { "User-Agent": "plain-metar" },
  signal: AbortSignal.timeout(60_000),
});
if (!response.ok) throw new Error(`The list: status ${response.status}`);

const file = gunzipSync(await response.arrayBuffer()).toString("utf8");
const stations = stationsSchema.parse(JSON.parse(file));

const codes = new Map<string, string>();
const unclear = new Set<string>();

for (const { icaoId, iataId, siteType } of stations) {
  if (!icaoId || !iataId || !siteType.includes("METAR")) continue;

  if (codes.has(iataId)) unclear.add(iataId);
  codes.set(iataId, icaoId);
}

// Two airports with the same code? Then we don't guess.
for (const code of unclear) codes.delete(code);

for (const [code, station] of Object.entries(corrections)) {
  codes.set(code, station);
}

if (codes.size < 4000 || codes.get("JNB") !== "FAOR") {
  throw new Error("This list looks wrong, so nothing was saved.");
}

const sorted = Object.fromEntries([...codes].sort());
await mkdir("data", { recursive: true });
await writeFile(
  "data/airline-codes.json",
  `${JSON.stringify(sorted, null, 2)}\n`,
);

console.log(`Saved ${codes.size} codes.`);
console.log(`Left out, because they're unclear: ${[...unclear].join(", ")}`);
```

Three decisions in there:

- **Only stations that send a METAR.** For the others you'd have no weather to show.
- **Unclear codes are left out.** Seven codes belong to two airports in this list, mostly because a city got a new airport. You can't see which one is right. "I don't know this code" is annoying, but the weather of another airport is wrong, and nobody would notice.
- **It checks itself.** If the service ever sends half a list, the script stops, and your good file stays as it is.

The list is sorted, so that Git shows only the lines that really changed.

### Is the list right?

Nearly. I compared it with [OurAirports](https://ourairports.com/data/), a list that's made by other people. Of the 4,781 codes that are in both, **4,757 are the same**. The rest are mostly small airports that moved or got a new code.

Some well-known ones were missing, such as Lusaka. That's what `corrections` is for. It's in the script and not in the JSON file, because the script makes that file again every time.

You'll never get a list like this perfect. That's why your page always shows the name of the airport below the code: a visitor can see where the weather is from.

Add the script to `package.json`, below `test:e2e`:

**/package.json** (part)
```json
    "test:e2e": "playwright test",
    "update:codes": "node scripts/update-airline-codes.mts"
```

**Terminal**
```powershell
pnpm update:codes
```

You should see that it saved more than 4,800 codes, and left out seven. Open `data/airline-codes.json`, and look up an airport that you know.

> **Is it bad to commit a file that a script made?** Usually yes, such as `.next`. But the build needs this one, and you don't want a release to fail because a weather service is slow. So this one belongs in Git, together with the script.

## Step 4: One function for both codes

**/app/lib/find-airport.ts**
```ts
import "server-only";
import airlineCodes from "@/data/airline-codes.json";
import { parseStation } from "@/metar/parse-station";

const stations: Record<string, string> = airlineCodes;

/** Turns "jnb" or "faor" into "FAOR", or gives null if we don't know it. */
export function findAirport(text: string): string | null {
  return parseStation(text) ?? stations[text.trim().toUpperCase()] ?? null;
}
```

**Why `Record<string, string>`?** TypeScript reads the JSON file, and knows all its codes by name. Then it doesn't let you look up a text that a visitor typed. This line says: it's a list with any text as its key. And because of `noUncheckedIndexedAccess`, it still reminds you that the answer can be `undefined`.

**Why `server-only`?** The list is about 80 KB. Import it in a component with `"use client"`, and every visitor has to download it. Now the build stops when somebody does that by accident.

`parseStation` doesn't change. It's part of your decoder, and a decoder shouldn't need a list of airports.

**/tests/unit/find-airport.test.ts**
```ts
import { expect, test } from "vitest";
import { findAirport } from "@/app/lib/find-airport";
import { popularStations } from "@/app/lib/stations";
import airlineCodes from "@/data/airline-codes.json";
import { parseStation } from "@/metar/parse-station";

test.each([
  ["JNB", "FAOR"],
  [" jnb ", "FAOR"],
  ["LHR", "EGLL"],
  ["hnd", "RJTT"],
  ["LUN", "FLKK"],
  ["faor", "FAOR"],
])("%j is %s", (text, expected) => {
  expect(findAirport(text)).toBe(expected);
});

test.each(["", "ZZZ", "Paris", "J B", "constructor"])(
  "doesn't know %j",
  (text) => {
    expect(findAirport(text)).toBeNull();
  },
);

test("every airport in the list has an address on this site", () => {
  const wrong = Object.entries(airlineCodes).filter(
    ([code, station]) =>
      !/^[A-Z]{3}$/.test(code) || parseStation(station) !== station,
  );

  expect(wrong).toEqual([]);
});

test("every airport on the home page has an airline code", () => {
  const known = new Set(Object.values(airlineCodes));

  expect(popularStations.filter(({ code }) => !known.has(code))).toEqual([]);
});
```

The last two don't test your code. They test the **data**, every time that somebody updates it.

## Step 5: The search box

**/app/actions.ts**
```ts
"use server";

import { redirect } from "next/navigation";
import { findAirport } from "@/app/lib/find-airport";

export type SearchState = {
  text: string;
  error: string | null;
};

export async function openStation(
  _previous: SearchState,
  formData: FormData,
): Promise<SearchState> {
  const text = String(formData.get("station") ?? "");
  const station = findAirport(text);

  if (!station) return { text, error: explain(text) };

  redirect(`/${station}`);
}

function explain(text: string): string {
  const code = text.trim().toUpperCase();

  return /^[A-Z]{3}$/.test(code)
    ? `We don't know an airport with the code ${code}. Does it have a code of four characters?`
    : "An airport code has three or four characters, such as JNB or FAOR.";
}
```

In `station-search.tsx`, change the example to the code that most people know:

**/app/components/station-search.tsx** (part)
```tsx
          placeholder="JNB"
```

And the first sentence of the "not found" page:

**/app/not-found.tsx** (part)
```tsx
      <p>
        Airport codes have three or four characters, such as JNB or FAOR for
        Johannesburg. Is yours right? Then this airport has no recent report.
        Some small airports don&apos;t send one at night.
      </p>
```

Your unit tests of the search change too:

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

test.each([" faor ", "jnb"])("opens the page of %j", async (text) => {
  await search(text);

  expect(redirect).toHaveBeenCalledWith("/FAOR");
});

test("explains what's wrong, and keeps what was typed", async () => {
  const state = await search("Paris");

  expect(redirect).not.toHaveBeenCalled();
  expect(state.text).toBe("Paris");
  expect(state.error).toContain("three or four characters");
});

test("says so when it doesn't know an airline code", async () => {
  const state = await search("zzz");

  expect(redirect).not.toHaveBeenCalled();
  expect(state.error).toContain("with the code ZZZ");
});
```

In the browser tests, two things change. In "explains what's wrong with a search", the message is new:

**/tests/e2e/airports.spec.ts** (part)
```ts
  await expect(page.getByText(/^An airport code has three/)).toBeVisible();
```

And replace the last test, "recognises an airline code":

**/tests/e2e/airports.spec.ts** (part)
```ts
test("finds an airport by its airline code", async ({ page }) => {
  await search(page, "jnb");

  await expect(page).toHaveURL("/FAOR");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Johannesburg",
  );
});
```

Start `pnpm dev`, and search for `jnb`, `LHR`, `zzz` and `Paris`.

### Does the list stay on the server?

You don't have to believe me. Build the site, and look for Johannesburg in everything that a browser can download:

**Terminal**
```powershell
pnpm build
```
```powershell
Get-ChildItem .next\static -Recurse -File | Select-String -SimpleMatch '"JNB":' -List
```

No answer means: it isn't there.

---

## Practice: `/jnb` as an address

People will type `metar.quintonvanvuuren.co.za/jnb`. Now that gives "No report found". Send them to `/FAOR`.

You only need to change `proxy.ts`. Write the tests first, and don't forget an airline code that nobody knows.

<details>
<summary><strong>Reveal the solution</strong></summary>

**/proxy.ts**
```ts
import { type NextRequest, NextResponse } from "next/server";
import { findAirport } from "@/app/lib/find-airport";

export function proxy(request: NextRequest) {
  const text = request.nextUrl.pathname.slice(1);
  const station = findAirport(text);

  if (station && station !== text) {
    return NextResponse.redirect(new URL(`/${station}`, request.url));
  }
}

export const config = {
  matcher: "/:station",
};
```

**/tests/unit/proxy.test.ts**
```ts
import { NextRequest } from "next/server";
import { expect, test } from "vitest";
import { proxy } from "@/proxy";

function redirectOf(path: string) {
  const response = proxy(new NextRequest(`https://example.com${path}`));
  return response?.headers.get("location");
}

test.each([
  ["/egll", "/EGLL"],
  ["/lhr", "/EGLL"],
  ["/LHR", "/EGLL"],
])("sends %s to %s", (path, expected) => {
  expect(redirectOf(path)).toBe(`https://example.com${expected}`);
});

test.each(["/", "/EGLL", "/ZZZ", "/icon.svg"])("leaves %s alone", (path) => {
  expect(redirectOf(path)).toBeUndefined();
});
```

It's the same function as in the search box, so both always give the same answer. And `/ZZZ` still ends at "No report found", because the page checks the address itself.

</details>

---

## Checkpoint

Stop `pnpm dev`, and run:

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

- [ ] 97 unit tests pass in 13 files, with the practice included
- [ ] 12 browser tests pass
- [ ] Searching for `jnb` opens Johannesburg
- [ ] `/lhr` goes to `/EGLL`
- [ ] The list isn't in `.next\static`

**Terminal**
```powershell
git add -A
```
```powershell
git commit -m "Chapter 6: Search by airline code"
```
```powershell
git push -u origin chapter-06-airline-codes
```

Open a pull request, wait for `checks` and `e2e`, and try `/jnb` on the preview. Then merge.

### After merging

**A new version.** Something was added, and nothing broke, so the middle number goes up:

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git tag -a v1.1.0 -m "Search by airline code"
```
```powershell
git push origin v1.1.0
```

**Your case study** still says that this has to come. On a new branch in your portfolio, change the last part of `content/case-studies/plain-metar.mdx`:

```mdx
## What comes next

At first you could only search by the codes that pilots use. Now the codes that travellers know work as well, such as JNB for Johannesburg. There's still a lot to add: clouds and visibility, and later maybe a map that you can zoom into, to find any airport.
```

---

## Quiz

**1. Why is the list of codes in Git, and the weather isn't?**

<details><summary>Answer</summary>

The list hardly ever changes, and you want the same one in every build. A report is old after an hour.

</details>

**2. An airport opens tomorrow with a new airline code. What do your visitors see, and what do you do?**

<details><summary>Answer</summary>

"We don't know an airport with the code…". The code of four characters works straight away, if the airport sends reports. You run `pnpm update:codes`, look in Git at what changed, and make a pull request.

</details>

**3. Why does the script leave out codes that belong to two airports?**

<details><summary>Answer</summary>

Because a guess can show the weather of the wrong airport, and that looks exactly like a right answer. When data has two answers, say that you don't know.

</details>

**4. What happens if you import `find-airport.ts` in `station-search.tsx`?**

<details><summary>Answer</summary>

The build stops with an error, because of `server-only`. Without that line it would work, and every visitor would download the whole list.

</details>

---

## You've completed Chapter 6

Your site is now for people who've never heard of `FAOR`. When it's merged and live, tell me **"Chapter 6 done"**.

### What could come next

- **Clouds and visibility.** `CAVOK`, `9999` and `BKN020`: the most common "Not decoded yet" on your site
- **A map** with all airports. The list that you downloaded also has the position of every station

### Recommended reading

- [Data API of the weather service](https://aviationweather.gov/data/api/)
- [Next.js docs: Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Node.js: Running TypeScript](https://nodejs.org/en/learn/typescript/run-natively)
- [Semantic Versioning](https://semver.org)
