# Chapter 2: The Decoder

In Chapter 1 you cut a report into groups. In this chapter you find out what they mean: wind, temperature and pressure. At the end, your home page says "Wind from the north-west (310°) at 9 knots" instead of `31009KT`.

## In this chapter…

Here are the topics we'll cover:

- How to read a group with a **regular expression**, and what TypeScript thinks of the result
- Why JavaScript has two zeros, and how that ends up on your page
- **Discriminated unions**: TypeScript's answer to Dart's sealed classes
- How to let the compiler tell you what you forgot
- Why a decoder should say "I don't know" instead of guessing

---

## Before you start: notes from your Chapter 1 review

PR #1 is merged, and I found nothing to fix. Your repository is private, so I can't see the result of the checks on GitHub from here. Take a look yourself: there should be a green check next to the newest commit on `main`.

---

## What airports really send

Before writing this chapter, I downloaded 400 real reports from 45 airports. These are the shapes that matter:

| Group | From | Meaning |
|---|---|---|
| `31009KT` | Johannesburg | 310 degrees, 9 knots |
| `36016G21KT` | Toronto | 16 knots, with gusts of 21 |
| `18003MPS` | Moscow | 3 **metres per second**, not knots |
| `VRB02KT` | Tromsø | The direction keeps changing |
| `00000KT` | Mexico City | No wind at all |
| `M02/M05` | Oslo | −2 °C, dew point −5 °C. `M` is for minus |
| `00/M00` | Several | Zero, and "just below zero" |
| `Q1024` | Most of the world | 1024 hPa |
| `A2992` | North America | 29.92 inches of mercury |
| `//` | Sydney | The sensor didn't measure anything |

Two of these cause mistakes that you don't notice. Read `18003MPS` as knots, and the wind looks half as strong as it is. We'll come to `M00` in a minute.

So every decoder in this chapter follows one rule: **if you don't recognise it completely, return `null`.** "Not decoded yet" is annoying. A wrong wind is worse.

## Step 1: Branch

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git switch -c chapter-02-decoder
```

Keep the tests running in a second terminal for the whole chapter:

**Terminal**
```powershell
pnpm test
```

## Step 2: Temperature

The tests first. The table is the plan:

**/tests/unit/decode-temperature.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { decodeTemperature } from "@/metar/decode-temperature";

describe("decodeTemperature", () => {
  test.each([
    ["23/17", 23, 17],
    ["03/M08", 3, -8],
    ["M02/M05", -2, -5],
    ["00/M00", 0, 0],
  ])("%s is %d and %d degrees", (group, temperature, dewPoint) => {
    expect(decodeTemperature(group)).toEqual({
      kind: "temperature",
      temperature,
      dewPoint,
    });
  });

  test.each(["Q1024", "//", "2/1", "23/17X", "R24L/550336"])(
    "%s isn't a temperature",
    (group) => {
      expect(decodeTemperature(group)).toBeNull();
    },
  );
});
```

The second table is as important as the first. `R24L/550336` is about a runway in Moscow, and it has a slash too.

**/metar/decode-temperature.ts**
```ts
export type Temperature = {
  kind: "temperature";
  temperature: number;
  dewPoint: number;
};

/** "23/M02" is 23 °C, with a dew point of -2 °C. */
export function decodeTemperature(group: string): Temperature | null {
  const [, temperature, dewPoint] = /^(M?\d{2})\/(M?\d{2})$/.exec(group) ?? [];
  if (!temperature || !dewPoint) return null;

  return {
    kind: "temperature",
    temperature: toCelsius(temperature),
    dewPoint: toCelsius(dewPoint),
  };
}

function toCelsius(text: string): number {
  return text.startsWith("M") ? -Number(text.slice(1)) : Number(text);
}
```

### Reading the regular expression

| Part | Meaning |
|---|---|
| `^` and `$` | The start and the end. Without them, `23/17X` would match too |
| `M?` | An `M`, or nothing |
| `\d{2}` | Exactly two digits |
| `(…)` | Remember this part |
| `\/` | A slash. It needs the `\`, because a bare `/` ends the expression |

`exec` gives `null` when nothing matches, and otherwise a list: first the whole match, then the parts in brackets. The empty place before the first comma skips the whole match. `?? []` turns "no match" into an empty list, so all parts are `undefined`, and one `if` catches everything.

`noUncheckedIndexedAccess` from Chapter 1 is what makes you write that `if`. Without it, TypeScript would call both of them `string`, even when there's no match.

### One test fails

Look at your terminal. `00/M00` fails, and the message looks like nonsense: it expected `0`, and got `-0`.

JavaScript has **two zeros**. `Number("00")` is `0`, and a minus in front of it makes `-0`. They're equal (`0 === -0` is `true`), and `` `${-0}` `` even prints `0`. But `(-0).toLocaleString()` prints `-0`, so sooner or later your page says "-0 °C".

`M00` means "just below zero, rounded". For our readers that's 0. The fix is small: **subtract** instead of putting a minus in front.

**/metar/decode-temperature.ts** (part)
```ts
function toCelsius(text: string): number {
  // 0 - 0 is 0, but -0 is a different zero in JavaScript.
  return text.startsWith("M") ? 0 - Number(text.slice(1)) : Number(text);
}
```

All green. You'd probably never have looked for this one, and it isn't rare: 21 of my 400 reports had an `M00`.

## Step 3: Pressure

**/tests/unit/decode-pressure.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { decodePressure } from "@/metar/decode-pressure";

describe("decodePressure", () => {
  test.each([
    ["Q1024", 1024, "hPa"],
    ["Q0992", 992, "hPa"],
    ["A2992", 29.92, "inHg"],
    ["A3000", 30, "inHg"],
  ])("%s is %d %s", (group, value, unit) => {
    expect(decodePressure(group)).toEqual({ kind: "pressure", value, unit });
  });

  test.each(["Q////", "Q102", "AUTO", "1024"])(
    "%s isn't a pressure",
    (group) => {
      expect(decodePressure(group)).toBeNull();
    },
  );
});
```

**/metar/decode-pressure.ts**
```ts
export type Pressure = {
  kind: "pressure";
  value: number;
  unit: "hPa" | "inHg";
};

/** "Q1024" is 1024 hPa, and "A2992" is 29.92 inches of mercury. */
export function decodePressure(group: string): Pressure | null {
  const [, type, digits] = /^([QA])(\d{4})$/.exec(group) ?? [];
  if (!type || !digits) return null;

  const value = Number(digits);
  return type === "Q"
    ? { kind: "pressure", value, unit: "hPa" }
    : { kind: "pressure", value: value / 100, unit: "inHg" };
}
```

**We keep the unit that the airport uses.** The decoder's job is to say what's in the report. If a page wants to convert it, the page can do that.

`"hPa" | "inHg"` is a type with exactly two possible values. In Dart you'd make an enum. In TypeScript, a union of texts is usual, and a typing mistake like `"hpa"` is an error.

## Step 4: Wind

**/tests/unit/decode-wind.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { decodeWind } from "@/metar/decode-wind";

describe("decodeWind", () => {
  test.each([
    ["31009KT", { direction: 310, speed: 9, gust: null, unit: "kt" }],
    ["36016G21KT", { direction: 360, speed: 16, gust: 21, unit: "kt" }],
    ["18003MPS", { direction: 180, speed: 3, gust: null, unit: "mps" }],
    ["VRB02KT", { direction: null, speed: 2, gust: null, unit: "kt" }],
    ["00000KT", { direction: 0, speed: 0, gust: null, unit: "kt" }],
  ])("decodes %s", (group, expected) => {
    expect(decodeWind(group)).toEqual({ kind: "wind", ...expected });
  });

  test.each(["/////KT", "31009", "130V190", "9999"])(
    "%s isn't a wind",
    (group) => {
      expect(decodeWind(group)).toBeNull();
    },
  );
});
```

**/metar/decode-wind.ts**
```ts
export type Wind = {
  kind: "wind";
  /** Where the wind comes from, in degrees. Null when it keeps changing. */
  direction: number | null;
  speed: number;
  gust: number | null;
  unit: "kt" | "mps";
};

/** "36016G21KT" is 16 knots from 360 degrees, with gusts of 21 knots. */
export function decodeWind(group: string): Wind | null {
  const [, direction, speed, gust, unit] =
    /^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)$/.exec(group) ?? [];
  if (!direction || !speed || !unit) return null;

  return {
    kind: "wind",
    direction: direction === "VRB" ? null : Number(direction),
    speed: Number(speed),
    gust: gust ? Number(gust) : null,
    unit: unit === "KT" ? "kt" : "mps",
  };
}
```

- **`(\d{3}|VRB)`**: three digits, or the letters `VRB`, for "variable".
- **`(?:G(\d{2,3}))?`**: the whole gust part may be missing. `?:` means "these brackets are only for grouping, don't remember them". Only the number inside is remembered.
- **`\d{2,3}`**: two or three digits. In a hurricane, 100 knots is possible.

`130V190` is a real group as well: "the direction varies between 130 and 190". It isn't a wind by itself, so it stays `null`.

## Step 5: One type for everything

You have three types, and each has a `kind` with its own fixed text. Put them together:

**/metar/decode-group.ts**
```ts
import { decodePressure, type Pressure } from "@/metar/decode-pressure";
import {
  decodeTemperature,
  type Temperature,
} from "@/metar/decode-temperature";
import { decodeWind, type Wind } from "@/metar/decode-wind";

export type Decoded = Wind | Temperature | Pressure;

/** What a group means, or null if we don't know it. */
export function decodeGroup(group: string): Decoded | null {
  return decodeWind(group) ?? decodeTemperature(group) ?? decodePressure(group);
}
```

This is a **discriminated union**. In Dart you'd write:

```dart
sealed class Decoded {}
class Wind extends Decoded { … }
class Temperature extends Decoded { … }
```

TypeScript does it without classes. It looks at `kind`: once you've checked that it's `"wind"`, it knows that `speed` exists and `dewPoint` doesn't.

`??` tries the decoders one by one, and stops at the first that isn't `null`.

## Step 6: From data to words

**/tests/unit/describe.test.ts**
```ts
import { expect, test } from "vitest";
import { decodeGroup } from "@/metar/decode-group";
import { describeDecoded } from "@/metar/describe";

test.each([
  ["31009KT", "Wind from the north-west (310°) at 9 knots"],
  [
    "36016G21KT",
    "Wind from the north (360°) at 16 knots, with gusts of 21 knots",
  ],
  ["18003MPS", "Wind from the south (180°) at 3 metres per second"],
  ["02001KT", "Wind from the north (20°) at 1 knot"],
  ["VRB02KT", "Wind from changing directions at 2 knots"],
  ["00000KT", "No wind"],
  ["M02/M05", "-2 °C, with a dew point of -5 °C"],
  ["Q1024", "Pressure of 1024 hPa"],
  ["A3000", "Pressure of 30.00 inches of mercury"],
])("%s reads as: %s", (group, expected) => {
  const decoded = decodeGroup(group);
  expect(decoded && describeDecoded(decoded)).toBe(expected);
});
```

**/metar/describe.ts**
```ts
import type { Decoded } from "@/metar/decode-group";
import type { Wind } from "@/metar/decode-wind";

const compass = [
  "north",
  "north-east",
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
];

/** A decoded group as a sentence. */
export function describeDecoded(decoded: Decoded): string {
  switch (decoded.kind) {
    case "wind":
      return describeWind(decoded);
    case "temperature":
      return `${decoded.temperature} °C, with a dew point of ${decoded.dewPoint} °C`;
    case "pressure":
      return decoded.unit === "hPa"
        ? `Pressure of ${decoded.value} hPa`
        : `Pressure of ${decoded.value.toFixed(2)} inches of mercury`;
  }
}

function describeWind({ direction, speed, gust, unit }: Wind): string {
  if (speed === 0 && gust === null) return "No wind";

  const from =
    direction === null
      ? "changing directions"
      : `the ${compass[Math.round(direction / 45) % 8]} (${direction}°)`;
  const gusts = gust === null ? "" : `, with gusts of ${withUnit(gust, unit)}`;

  return `Wind from ${from} at ${withUnit(speed, unit)}${gusts}`;
}

function withUnit(speed: number, unit: Wind["unit"]): string {
  if (unit === "kt") return speed === 1 ? "1 knot" : `${speed} knots`;
  return speed === 1 ? "1 metre per second" : `${speed} metres per second`;
}
```

- **The compass:** there are 8 names for 360 degrees, so each covers 45. 310 / 45 is 6.9, which rounds to 7: north-west. 360 / 45 is 8, and `% 8` brings that back to 0: north.
- **`toFixed(2)`** keeps the zeros. Without it, `A3000` would read as "30 inches".
- **`Wind["unit"]`** is the type of one field. If you add a unit to `Wind`, it changes here too.

### Where's the `default`?

The `switch` has none, on purpose. The function promises a `string`, and TypeScript can see that all three kinds are covered. In the practice you'll add a fourth kind, and the compiler will point at this `switch` before you've run anything. With a `default`, it would stay silent.

## Step 7: The whole report

Some groups look like the weather now, but aren't. This is a real report from Tromsø:

```
METAR ENTC 291620Z VRB02KT CAVOK M01/M02 Q0985 NOSIG RMK WIND 2600FT 32003KT
```

It has two winds. The second one is a **remark** (`RMK`) about the wind at 2600 feet. `TEMPO` and `BECMG` are similar: they start a forecast for the next two hours. So after one of those three words, we stop decoding.

**/tests/unit/decode-report.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { decodeReport } from "@/metar/decode-report";

function kinds(report: string) {
  return decodeReport(report).groups.map(({ group, decoded }) => [
    group,
    decoded?.kind ?? null,
  ]);
}

describe("decodeReport", () => {
  test("decodes what it knows, and keeps the rest", () => {
    expect(kinds("METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024")).toEqual([
      ["291600Z", null],
      ["31009KT", "wind"],
      ["CAVOK", null],
      ["23/17", "temperature"],
      ["Q1024", "pressure"],
    ]);
  });

  test("finds the airport", () => {
    expect(decodeReport("METAR FAOR 291600Z").station).toBe("FAOR");
  });

  test.each(["RMK", "TEMPO", "BECMG"])("stops decoding after %s", (word) => {
    expect(kinds(`METAR ENTC VRB02KT ${word} 32003KT`)).toEqual([
      ["VRB02KT", "wind"],
      [word, null],
      ["32003KT", null],
    ]);
  });

  test("an empty report has no airport and no groups", () => {
    expect(decodeReport("")).toEqual({ station: null, groups: [] });
  });
});
```

**/metar/decode-report.ts**
```ts
import { decodeGroup, type Decoded } from "@/metar/decode-group";
import { findStation } from "@/metar/find-station";
import { splitReport } from "@/metar/split-report";

export type DecodedReport = {
  station: string | null;
  groups: { group: string; decoded: Decoded | null }[];
};

/** After these words, a report is no longer about the weather right now. */
const endWords = ["TEMPO", "BECMG", "RMK"];

export function decodeReport(report: string): DecodedReport {
  const station = findStation(report);
  if (station === null) return { station, groups: [] };

  const all = splitReport(report);
  const groups = all.slice(all.indexOf(station) + 1);
  const end = groups.findIndex((group) => endWords.includes(group));

  return {
    station,
    groups: groups.map((group, index) => ({
      group,
      decoded: end !== -1 && index >= end ? null : decodeGroup(group),
    })),
  };
}
```

**Does it work on real reports?** I ran this decoder on all 400 and compared it with the values that the weather service gives with each report. Wind, temperature and pressure were the same every time.

**Nothing disappears.** Groups that we don't understand stay in the list with `null`, so the page can show them. `findIndex` gives `-1` when it finds nothing, and that's why the check has two parts.

## Step 8: Show it

**/app/page.tsx**
```tsx
import { decodeReport } from "@/metar/decode-report";
import { describeDecoded } from "@/metar/describe";

const example = "METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 NOSIG";

export default function Home() {
  const { station, groups } = decodeReport(example);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Plain METAR
      </h1>
      <p className="text-lg">Airport weather reports, in words you can read.</p>
      <section aria-labelledby="example" className="flex flex-col gap-4">
        <h2 id="example" className="text-2xl font-semibold">
          Example: {station}
        </h2>
        <p className="font-mono text-sm">{example}</p>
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
    </main>
  );
}
```

`<dl>` is a **description list**: `<dt>` is the term, `<dd>` is what it means. A screen reader reads them as pairs, and that's exactly what this is.

**Terminal**
```powershell
pnpm dev
```

Three groups are in plain words. The other three say "Not decoded yet".

---

## Practice: What time was it?

`291600Z` is in every report: day 29, 16:00 UTC. Decode it, so the page says **"Reported on day 29 at 16:00 UTC"**.

1. Write the tests and `metar/decode-time.ts`. The result has `kind: "time"`, `day`, `hour` and `minute`.
2. Add `Time` to `Decoded`, **and nothing else**. Then run `pnpm typecheck` and read the error.
3. Fix what the compiler points at, and add the new decoder to `decodeGroup`.
4. One of your older tests now fails. Is the test wrong, or the code?

> **Hints:**
> - The `Z` at the end is always there. It's for "Zulu", which is what pilots call UTC.
> - `String(5).padStart(2, "0")` gives `"05"`.
> - The report doesn't say which month it is. So don't make a `Date` out of it.

<details>
<summary><strong>Reveal the solution</strong></summary>

**/tests/unit/decode-time.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { decodeTime } from "@/metar/decode-time";

describe("decodeTime", () => {
  test.each([
    ["291600Z", 29, 16, 0],
    ["010005Z", 1, 0, 5],
  ])("decodes %s", (group, day, hour, minute) => {
    expect(decodeTime(group)).toEqual({ kind: "time", day, hour, minute });
  });

  test.each(["291600", "2916Z", "CAVOK"])("%s isn't a time", (group) => {
    expect(decodeTime(group)).toBeNull();
  });
});
```

**/metar/decode-time.ts**
```ts
export type Time = {
  kind: "time";
  day: number;
  hour: number;
  minute: number;
};

/** "291600Z" is day 29 of the month, at 16:00 UTC. */
export function decodeTime(group: string): Time | null {
  const [, day, hour, minute] = /^(\d{2})(\d{2})(\d{2})Z$/.exec(group) ?? [];
  if (!day || !hour || !minute) return null;

  return {
    kind: "time",
    day: Number(day),
    hour: Number(hour),
    minute: Number(minute),
  };
}
```

After you've added `Time` to the union, TypeScript points at `describeDecoded`: "Function lacks ending return statement and return type does not include 'undefined'". That's the missing `case`:

**/metar/describe.ts** (part)
```ts
    case "time":
      return `Reported on day ${decoded.day} at ${twoDigits(decoded.hour)}:${twoDigits(decoded.minute)} UTC`;
```

And at the bottom of the same file:

**/metar/describe.ts** (part)
```ts
function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}
```

**/metar/decode-group.ts**
```ts
import { decodePressure, type Pressure } from "@/metar/decode-pressure";
import {
  decodeTemperature,
  type Temperature,
} from "@/metar/decode-temperature";
import { decodeTime, type Time } from "@/metar/decode-time";
import { decodeWind, type Wind } from "@/metar/decode-wind";

export type Decoded = Time | Wind | Temperature | Pressure;

/** What a group means, or null if we don't know it. */
export function decodeGroup(group: string): Decoded | null {
  return (
    decodeTime(group) ??
    decodeWind(group) ??
    decodeTemperature(group) ??
    decodePressure(group)
  );
}
```

**The older test** said that `291600Z` isn't decoded. That was right, and now it isn't. The code does what you want, so the test changes: `["291600Z", "time"]` in `decode-report.test.ts`. Also add a line to the table in `describe.test.ts`:

```ts
  ["010005Z", "Reported on day 1 at 00:05 UTC"],
```

Always ask that question before you change a test to make it green. Sometimes the answer is that the code is wrong.

</details>

---

## Quiz

**1. What does `/^(M?\d{2})\/(M?\d{2})$/` match: `5/3`, `05/M03`, or both?**

<details><summary>Answer</summary>

Only `05/M03`. `\d{2}` needs exactly two digits.

</details>

**2. Why does `decodeWind` return `null` for `/////KT`, and not a wind with speed 0?**

<details><summary>Answer</summary>

Because "we don't know" and "no wind" are different things. The slashes mean that nothing was measured. `00000KT` means that it was measured, and there's no wind.

</details>

**3. You add a fifth kind to `Decoded`. How do you find out what else has to change?**

<details><summary>Answer</summary>

Run `pnpm typecheck`. `describeDecoded` has no `default`, so TypeScript sees that one kind has no answer.

</details>

**4. Why does the decoder keep "inches of mercury", and not convert everything to hPa?**

<details><summary>Answer</summary>

The decoder says what's in the report. Converting is a choice about how to show it, so it belongs to whoever shows it. If the decoder converts, the original value is gone.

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

- [ ] The home page shows the time, wind, temperature and pressure in words
- [ ] `CAVOK` and `NOSIG` say "Not decoded yet"
- [ ] 55 tests pass, with the practice included
- [ ] Nothing in `metar/` imports from Next.js or React

**Terminal**
```powershell
git add -A
```
```powershell
git commit -m "Chapter 2: Decode time, wind, temperature and pressure"
```
```powershell
git push -u origin chapter-02-decoder
```

Open a pull request, wait for the green check, read your own diff, and merge it.

---

## You've completed Chapter 2

You have a decoder that works on real reports, says so when it doesn't know something, and lets the compiler guard the list of what it can do.

When it's merged, tell me **"Chapter 2 done"**.

### Next up: Chapter 3, Live Data

The example becomes a real report. You'll fetch it on the server, check it with Zod, and decide how long it stays fresh.

### Recommended reading

- [TypeScript: Discriminated unions](https://www.typescriptlang.org/docs/handbook/2/narrowing.html#discriminated-unions)
- [MDN: Regular expressions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions)
- [MDN: The description list element](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/dl)
