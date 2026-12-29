# Chapter 1: Setup

Airports publish their weather as one cryptic line, called a **METAR**. In this project you'll build a site that turns that line into plain text. In this chapter you lay the foundation: a new Next.js app, stricter TypeScript, tests, and checks on GitHub from the first day.

On your portfolio, the tests came in Chapter 23. Here they come first, because a decoder is mostly rules, and rules are easy to test.

## In this chapter…

Here are the topics we'll cover:

- How to create a new app, and what we choose differently this time
- How a METAR is built up
- How one TypeScript setting protects you from groups that aren't there
- How to write your first function and its tests, without any Next.js in it
- How to run every check on GitHub before you merge

---

## Before you begin

**Terminal**
```powershell
node -v
```
```powershell
pnpm.cmd -v
```

Node should start with `24`. Any pnpm from version 12 is fine.

> **Is your portfolio's dev server still running?** Then this app gets port 3001 instead of 3000. Read the address in the terminal, or stop the other one first.

## Step 1: Create the app

This file is already in `C:\Dev\web\plain-metar\docs`. `create-next-app` allows a `docs` folder, so you can create the app around it:

**Terminal**
```powershell
cd C:\Dev\web\plain-metar
```
```powershell
pnpm.cmd create next-app@latest . --ts --tailwind --eslint --app --no-src-dir --import-alias "@/*" --use-pnpm --no-react-compiler --cache-components --agents-md
```

You know most of these flags from your portfolio. One is different:

| Flag | Then | Now | Why |
|---|---|---|---|
| Cache Components | Off, until Chapter 13 | **On** | You know how it works now. Weather gets old quickly, so we want to decide for every part of a page how fresh it has to be |

At the end you may see "1 peer dependency has issues: eslint". You know that one too, and it's harmless.

`create-next-app` also makes a Git repository with a first commit. Depending on your Git settings, that branch is called `master`. GitHub and our checks expect `main`:

**Terminal**
```powershell
git branch -M main
```

## Step 2: Put it on GitHub

1. On GitHub, choose **New repository** and name it `plain-metar`
2. Choose **Private**. You can make it public later
3. Leave the README, `.gitignore` and licence **off**. The repository has to be empty, because you already have a first commit

**Terminal**
```powershell
git remote add origin https://github.com/Quint0n01/plain-metar.git
```
```powershell
git push -u origin main
```

From here on we work as before: one branch and one PR per chapter.

**Terminal**
```powershell
git switch -c chapter-01-setup
```

## Step 3: Tools and settings

**Terminal**
```powershell
pnpm.cmd add -D vitest prettier prettier-plugin-tailwindcss @types/node@24
```

These four files are small, and you've seen them all before:

**/.prettierrc.json**
```json
{
  "plugins": ["prettier-plugin-tailwindcss"],
  "tailwindStylesheet": "./app/globals.css"
}
```

**/.prettierignore**
```
pnpm-lock.yaml
docs
```

**/.gitattributes**
```
* text=auto eol=lf
*.png binary
*.ico binary
```

**/vitest.config.mts**
```ts
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/unit/**/*.test.ts"],
  },
});
```

Now replace the `scripts` in `package.json`, and add `engines` below them. `engines` tells GitHub, and later Vercel, which Node.js to use:

**/package.json** (part)
```json
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint",
    "format": "prettier --write .",
    "format:check": "prettier --check .",
    "typecheck": "next typegen && tsc --noEmit",
    "test": "vitest"
  },
  "engines": {
    "node": "24.x"
  },
```

### One stricter setting

A METAR is a list of groups, and you never know how many there are. Some airports leave things out. So this project will read from arrays all the time, and that's exactly where TypeScript is too friendly.

With only `strict` on, TypeScript believes that `groups[5]` always exists. If the list has three groups, you get `undefined`, and your program crashes on the next line. Dart would throw a `RangeError` right there. JavaScript says nothing.

Add one line below `"strict": true`:

**/tsconfig.json** (part)
```json
    "strict": true,
    "noUncheckedIndexedAccess": true,
```

Now `groups[5]` has the type `string | undefined`, and TypeScript makes you deal with the second case. You'll see it work in Step 5.

## Step 4: Clean up the starter

**Terminal**
```powershell
Remove-Item public\*.svg
```

The layout gets a footer, so that the warning is on every page, including the ones we haven't made yet. People could take this for official weather information, and it isn't:

**/app/layout.tsx**
```tsx
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Plain METAR",
  description: "Airport weather reports, in words you can read.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {children}
        <footer className="px-6 py-8 text-center text-sm">
          Made to learn from. <strong>Not for flight planning.</strong>
        </footer>
      </body>
    </html>
  );
}
```

The starter loads the Geist font, but its CSS still says Arial. Change that one line:

**/app/globals.css** (part)
```css
body {
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-geist-sans), sans-serif;
}
```

And a README that's about your project:

**/README.md**
````md
# Plain METAR

Turns airport weather reports into words you can read. Not for flight planning.

## Run it

You need Node.js 24 and pnpm.

```bash
pnpm install
pnpm dev
```
````

## Step 5: The first piece of the decoder

This is a real report from Johannesburg:

```
METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 NOSIG
```

It's a list of **groups** with spaces between them:

| Group | Meaning |
|---|---|
| `METAR` | A regular report. `SPECI` is an extra one, when the weather changes suddenly |
| `FAOR` | The airport: O.R. Tambo, Johannesburg |
| `291600Z` | Day 29, 16:00 UTC |
| `31009KT` | Wind from 310 degrees, at 9 knots |
| `CAVOK` | "Ceiling and visibility OK" |
| `23/17` | 23 °C, with a dew point of 17 °C |
| `Q1024` | Pressure: 1024 hPa |
| `NOSIG` | No significant change expected |

So the first job is to cut the line into groups. **Write the tests first.** They describe what you want before you think about how:

**/tests/unit/split-report.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { splitReport } from "@/metar/split-report";

describe("splitReport", () => {
  test("cuts a report into its groups", () => {
    expect(splitReport("METAR FAOR 291600Z 31009KT")).toEqual([
      "METAR",
      "FAOR",
      "291600Z",
      "31009KT",
    ]);
  });

  test("ignores extra spaces and line breaks", () => {
    expect(splitReport("  FAOR  291600Z\n31009KT ")).toEqual([
      "FAOR",
      "291600Z",
      "31009KT",
    ]);
  });

  test("an empty report has no groups", () => {
    expect(splitReport("")).toEqual([]);
  });
});
```

**Terminal**
```powershell
pnpm.cmd test
```

It fails, because `split-report` doesn't exist yet. That's what you want to see: a test that can't fail proves nothing. Leave it running, and write the function:

**/metar/split-report.ts**
```ts
/** Cuts a report into its groups: "FAOR 291600Z" becomes ["FAOR", "291600Z"]. */
export function splitReport(report: string): string[] {
  return report.split(/\s+/).filter((group) => group !== "");
}
```

Three tests pass as soon as you save.

- **`/\s+/`** means "one or more spaces, tabs or line breaks". Long reports often have a line break in the middle.
- **The `filter`** is there because `"".split(/\s+/)` gives `[""]`: a list with one empty group, not an empty list. Take the filter out for a moment, and two tests fail. Put it back.

### Why `metar/`, and not `app/lib/`?

The `metar` folder has one rule: **nothing from Next.js or React goes in it.** It's plain TypeScript, text in and data out. That makes it easy to test, and later you can publish it on npm without taking it apart.

### See the strict setting work

Add this line inside `splitReport`, above the `return`:

```ts
  report.split(" ")[5].length;
```

Your editor underlines it: **Object is possibly 'undefined'**. Without `noUncheckedIndexedAccess` there'd be no warning at all, and a short report would crash the page. Remove the line again.

## Step 6: Show it

The home page cuts up an example report. In Chapter 3 it will be a live one:

**/app/page.tsx**
```tsx
import { splitReport } from "@/metar/split-report";

const example = "METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 NOSIG";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Plain METAR
      </h1>
      <p className="text-lg">Airport weather reports, in words you can read.</p>
      <ul aria-label="Example report" className="flex flex-wrap gap-2">
        {splitReport(example).map((group, index) => (
          <li
            key={index}
            className="rounded-md border border-current/20 px-3 py-1.5 font-mono text-sm"
          >
            {group}
          </li>
        ))}
      </ul>
    </main>
  );
}
```

**Terminal**
```powershell
pnpm.cmd dev
```

You should see the eight groups, each in its own box, and the warning at the bottom.

> **An index as a key?** React usually wants something better. Here it's right: the list never changes order, and a group can appear twice in one report, so the text isn't unique.

## Step 7: Checks on GitHub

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
      - run: pnpm build
```

It's the workflow from your portfolio, with one step more. `pnpm build` is there because Vercel doesn't build this project yet. On GitHub, `vitest` sees that nobody is watching, runs once and stops.

---

## Practice: Which airport is it?

Write `findStation`, a function that gives the airport code of a report:

| Report | Result |
|---|---|
| `METAR FAOR 291600Z 31009KT` | `"FAOR"` |
| `SPECI UUEE 291610Z 18003MPS` | `"UUEE"` |
| `FACT 291600Z 30014KT` (some sources leave out the first word) | `"FACT"` |
| `METAR` | `null` |
| An empty report | `null` |

Put it in `metar/find-station.ts`, with its tests in `tests/unit/find-station.test.ts`. **Tests first.**

> **Hints:**
> - `test.each` runs one test for every row of a table. You used it in Chapter 23.
> - `const [first, second] = splitReport(report);` works for a list that's too short as well. Hover over `second` to see its type.
> - `value ?? null` gives `null` when `value` is `undefined`.

<details>
<summary><strong>Reveal the solution</strong></summary>

**/tests/unit/find-station.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { findStation } from "@/metar/find-station";

describe("findStation", () => {
  test.each([
    ["METAR FAOR 291600Z 31009KT", "FAOR"],
    ["SPECI UUEE 291610Z 18003MPS", "UUEE"],
    ["FACT 291600Z 30014KT", "FACT"],
    ["METAR", null],
    ["", null],
  ])("%j gives %j", (report, expected) => {
    expect(findStation(report)).toBe(expected);
  });
});
```

**/metar/find-station.ts**
```ts
import { splitReport } from "@/metar/split-report";

/** The airport code of a report, or null if there isn't one. */
export function findStation(report: string): string | null {
  const [first, second] = splitReport(report);
  const hasType = first === "METAR" || first === "SPECI";

  return (hasType ? second : first) ?? null;
}
```

**Why `null` and not an error?** A report without an airport isn't a mistake in your program. It's something that can happen with data from outside. With `string | null`, whoever uses the function has to think about it.

This version believes that the first group is an airport code, even if it says `HELLO`. That's fine for now. In Chapter 3 you'll check what comes in from the weather service.

</details>

---

## Quiz

**1. `noUncheckedIndexedAccess` is on, and `groups` is a `string[]`. What's the type of `groups[0]`?**

<details><summary>Answer</summary>

`string | undefined`. TypeScript doesn't know how long the list is, so even the first item may be missing.

</details>

**2. Why does `metar/` get no imports from Next.js or React?**

<details><summary>Answer</summary>

So it can be used and tested anywhere: in this app, in a test, and later as a package on npm. The page depends on the decoder, and never the other way round.

</details>

**3. Why do you want to see a new test fail first?**

<details><summary>Answer</summary>

Because then you know that it can. A test that's green before you've written the code isn't testing that code.

</details>

**4. `"".split(/\s+/)` gives a list. What's in it?**

<details><summary>Answer</summary>

One empty string: `[""]`. That's why `splitReport` needs the filter.

</details>

---

## Checkpoint

Format everything once, and run the checks that GitHub will run:

**Terminal**
```powershell
pnpm.cmd format
```
```powershell
pnpm.cmd lint
```
```powershell
pnpm.cmd typecheck
```
```powershell
pnpm.cmd test run
```
```powershell
pnpm.cmd build
```

Before moving on, make sure that:

- [ ] The home page shows eight groups, and "Not for flight planning" at the bottom
- [ ] The tab says "Plain METAR"
- [ ] 8 tests pass: three for `splitReport` and five for `findStation`
- [ ] Lint, types and build give no errors. In the build, `/` is marked `○ (Static)`

**Terminal**
```powershell
git add -A
```
```powershell
git commit -m "Chapter 1: Setup, tests and the first piece of the decoder"
```
```powershell
git push -u origin chapter-01-setup
```

Open a pull request on GitHub, wait for the green check, read your own diff, and merge it.

---

## You've completed Chapter 1

You have an app that builds, a strict compiler, tests that run on every push, and the first piece of a decoder that knows nothing about Next.js.

When it's merged, tell me **"Chapter 1 done"**. I'll review it, and write the next chapter.

### Next up: Chapter 2, The Decoder

Wind, temperature and pressure. They look simple, until Beijing measures in metres per second, New York in inches, and Oslo writes −2 as `M02`.

### Recommended reading

- [TypeScript: noUncheckedIndexedAccess](https://www.typescriptlang.org/tsconfig/#noUncheckedIndexedAccess)
- [Vitest: Writing tests](https://vitest.dev/guide/learn/writing-tests)
- [Next.js docs: Testing with Vitest](https://nextjs.org/docs/app/guides/testing/vitest)
- [Wikipedia: METAR](https://en.wikipedia.org/wiki/METAR)
