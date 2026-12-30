# Chapter 7: Clouds and Visibility

Look at your own site: `CAVOK`, `9999` and `BKN020` all say "Not decoded yet". In this chapter your decoder learns to look out of the window.

## In this chapter…

Here are the topics we'll cover:

- How to add something to a decoder that already works, without breaking it
- Numbers that don't mean what they say, such as `9999`
- A group with a space in it, and why `split` isn't enough
- Four ways to say "no clouds"
- How to let the compiler tell you what's missing

---

## Before you start: notes from your Chapter 6 review

PR #8 is merged, your code is right, and `/jnb`, `/LHR` and `/lun` all work on your live site. You made the example in the search box `FAOR or JNB`. That's better than mine, because it shows that both are allowed.

---

## Step 1: Branch, and look at real reports first

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git switch -c chapter-07-clouds-and-visibility
```

Before writing this chapter, I counted the groups in all 5,069 reports in the world at one moment. This is what your decoder has to know:

| Group | Meaning |
|---|---|
| `9999` | You can see 10 km or more |
| `0350` | You can see 350 metres |
| `10SM`, `1/2SM` | Miles, in America (*statute miles*) |
| `M1/4SM` | Less than a quarter of a mile. The `M` is for *minus*, as in the temperature |
| `BKN020` | Mostly cloudy, at 2,000 feet |
| `FEW066CB` | A few clouds at 6,600 feet, and they're thunderclouds |
| `VV001` | The sky is hidden, for example by fog |
| `CLR`, `SKC`, `NSC`, `NCD` | No clouds, in four different ways |
| `CAVOK` | *Ceiling and visibility OK*: nothing to worry about |

**How much of the sky?** People at airports divide the sky into eight parts:

| Code | Parts | In plain words |
|---|---|---|
| `FEW` | 1 or 2 | A few clouds |
| `SCT` (*scattered*) | 3 or 4 | Scattered clouds |
| `BKN` (*broken*) | 5 to 7 | Mostly cloudy |
| `OVC` (*overcast*) | 8 | Completely cloudy |

The three digits are the height in **hundreds** of feet, above the airport and not above the sea.

## Step 2: A group with a space

There's one group that breaks your oldest function. In America, one and a half miles is `1 1/2SM`, with a space. `splitReport` cuts at every space, so you get `1` and `1/2SM`. Then your site would say **half a mile**, and that's dangerously wrong.

Start with the test. Add it to the others in `split-report.test.ts`, inside `describe`:

**/tests/unit/split-report.test.ts** (part)
```ts
  test("keeps a distance with a space together", () => {
    expect(splitReport("KBOS 36010KT 1 1/2SM BR")).toEqual([
      "KBOS",
      "36010KT",
      "1 1/2SM",
      "BR",
    ]);
    expect(splitReport("36010KT 1/2SM")).toEqual(["36010KT", "1/2SM"]);
  });
```

Run `pnpm test`, and see it fail. Now turn the question around. Don't say where to **cut**, say what a group **looks like**:

**/metar/split-report.ts**
```ts
/** Cuts a report into its groups: "FAOR 291600Z" becomes ["FAOR", "291600Z"]. */
export function splitReport(report: string): string[] {
  // American distances can have a space: "1 1/2SM" is one group.
  return report.match(/\d \d\/\d{1,2}SM|\S+/g) ?? [];
}
```

A group is a distance with a space, **or** everything up to the next space. The order matters: JavaScript tries the left side first. And you don't need `filter` any more, because there are no empty pieces.

## Step 3: How far can you see?

**/tests/unit/decode-visibility.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { decodeVisibility } from "@/metar/decode-visibility";

describe("decodeVisibility", () => {
  test.each([
    ["0350", { distance: 350, unit: "m", limit: null }],
    ["9999", { distance: 10000, unit: "m", limit: "more" }],
    ["0000", { distance: 50, unit: "m", limit: "less" }],
    ["4500NDV", { distance: 4500, unit: "m", limit: null }],
    ["10SM", { distance: 10, unit: "mi", limit: null }],
    ["1/2SM", { distance: 0.5, unit: "mi", limit: null }],
    ["1 1/2SM", { distance: 1.5, unit: "mi", limit: null }],
    ["M1/4SM", { distance: 0.25, unit: "mi", limit: "less" }],
  ])("decodes %s", (group, expected) => {
    expect(decodeVisibility(group)).toEqual({
      kind: "visibility",
      ...expected,
    });
  });

  test.each(["////", "SM", "////SM", "1/0SM", "0550W", "Q1024", "110V210"])(
    "%s isn't a visibility",
    (group) => {
      expect(decodeVisibility(group)).toBeNull();
    },
  );
});
```

**/metar/decode-visibility.ts**
```ts
export type Visibility = {
  kind: "visibility";
  distance: number;
  unit: "m" | "mi";
  /** "more" is this distance or more, and "less" is less than this. */
  limit: "more" | "less" | null;
};

/** "0350" is 350 metres, "9999" is 10 km or more, and "1/2SM" is half a mile. */
export function decodeVisibility(group: string): Visibility | null {
  return decodeMetres(group) ?? decodeMiles(group);
}

function decodeMetres(group: string): Visibility | null {
  // NDV: the machine can't see if one direction is worse.
  const [, digits] = /^(\d{4})(?:NDV)?$/.exec(group) ?? [];
  if (!digits) return null;

  const visibility = { kind: "visibility", unit: "m" } as const;
  if (digits === "9999") {
    return { ...visibility, distance: 10000, limit: "more" };
  }
  if (digits === "0000") return { ...visibility, distance: 50, limit: "less" };
  return { ...visibility, distance: Number(digits), limit: null };
}

function decodeMiles(group: string): Visibility | null {
  const [match, less, miles, extra, top, bottom] =
    /^(M)?(?:(\d{1,2})|(?:(\d) )?(\d)\/([1-9]\d?))SM$/.exec(group) ?? [];
  if (!match) return null;

  return {
    kind: "visibility",
    distance: miles
      ? Number(miles)
      : Number(extra ?? 0) + Number(top) / Number(bottom),
    unit: "mi",
    limit: less ? "less" : null,
  };
}
```

**`9999` isn't 9,999 metres.** It's the highest number with four digits, and it means "10 km or more". Such a number with a secret meaning is called a *sentinel value*. Translate it as early as possible, so that the rest of your code never has to know about it.

The regular expression for miles has two halves, with a `|` in between: a whole number (`10`), or a fraction with maybe a number in front (`1/2`, `1 1/2`).

> **`10SM` can also mean "10 or more".** American machines don't count any further. But in Canada you also see `15SM`, so there it can be exactly 10. You can't tell from the group, so we say what it says: 10 miles.

## Step 4: What's in the sky?

**/tests/unit/decode-clouds.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { decodeClouds } from "@/metar/decode-clouds";

describe("decodeClouds", () => {
  test.each([
    ["FEW020", { amount: "few", height: 2000, type: null }],
    ["SCT005", { amount: "scattered", height: 500, type: null }],
    ["BKN020TCU", { amount: "broken", height: 2000, type: "towering" }],
    ["FEW066CB", { amount: "few", height: 6600, type: "thunder" }],
    ["OVC110///", { amount: "overcast", height: 11000, type: null }],
    ["BKN///", { amount: "broken", height: null, type: null }],
  ])("decodes %s", (group, expected) => {
    expect(decodeClouds(group)).toEqual({ kind: "clouds", ...expected });
  });

  test.each([
    ["VV001", 100],
    ["VV///", null],
  ])("%s means that the sky is hidden", (group, height) => {
    expect(decodeClouds(group)).toEqual({ kind: "hidden-sky", height });
  });

  test.each([
    ["CAVOK", "all-ok"],
    ["SKC", "none"],
    ["NSC", "unimportant"],
    ["CLR", "undetected"],
    ["NCD", "undetected"],
  ])("%s means that the sky is clear", (group, reason) => {
    expect(decodeClouds(group)).toEqual({ kind: "clear-sky", reason });
  });

  test.each(["//////", "BKN", "BKN20", "///TCU", "constructor"])(
    "%s isn't about clouds",
    (group) => {
      expect(decodeClouds(group)).toBeNull();
    },
  );
});
```

**/metar/decode-clouds.ts**
```ts
export type Clouds = {
  kind: "clouds";
  amount: "few" | "scattered" | "broken" | "overcast";
  /** In feet above the airport. Null when it's unknown. */
  height: number | null;
  type: "thunder" | "towering" | null;
};

export type HiddenSky = {
  kind: "hidden-sky";
  /** How far you can look up, in feet. Null when it's unknown. */
  height: number | null;
};

export type ClearSky = {
  kind: "clear-sky";
  reason: "all-ok" | "none" | "unimportant" | "undetected";
};

const amounts = new Map<string, Clouds["amount"]>([
  ["FEW", "few"],
  ["SCT", "scattered"],
  ["BKN", "broken"],
  ["OVC", "overcast"],
]);

const clearSkies = new Map<string, ClearSky["reason"]>([
  ["CAVOK", "all-ok"],
  ["SKC", "none"],
  ["NSC", "unimportant"],
  ["CLR", "undetected"],
  ["NCD", "undetected"],
]);

/** "BKN020" is mostly cloudy at 2000 feet, and "CLR" is a clear sky. */
export function decodeClouds(
  group: string,
): Clouds | HiddenSky | ClearSky | null {
  const reason = clearSkies.get(group);
  if (reason) return { kind: "clear-sky", reason };

  const [, code, digits, type] =
    /^(FEW|SCT|BKN|OVC|VV)(\d{3}|\/{3})(CB|TCU|\/{3})?$/.exec(group) ?? [];
  if (!code || !digits) return null;

  const height = digits === "///" ? null : Number(digits) * 100;
  const amount = amounts.get(code);
  if (!amount) return { kind: "hidden-sky", height };

  return { kind: "clouds", amount, height, type: decodeType(type) };
}

function decodeType(type: string | undefined): Clouds["type"] {
  if (type === "CB") return "thunder";
  if (type === "TCU") return "towering";
  return null;
}
```

**Slashes mean "the machine doesn't know".** In `BKN///` that's the height, so it's `null`. In `OVC110///` it's only the type of cloud. The height is still useful, so we keep it.

**Why a `Map`, and not a plain object?** An object has more in it than you put there. `{}["constructor"]` isn't `undefined`: it's a function that every object inherits. A `Map` only knows what you gave it. That's a good habit when you look up text from outside.

**Four kinds of "nothing"** keep their difference. `SKC` is a person who looked up and saw no clouds. `NCD` is a machine that didn't find any. That isn't the same.

## Step 5: Let the compiler find the rest

**/metar/decode-group.ts**
```ts
import {
  type ClearSky,
  type Clouds,
  decodeClouds,
  type HiddenSky,
} from "@/metar/decode-clouds";
import { decodePressure, type Pressure } from "@/metar/decode-pressure";
import {
  decodeTemperature,
  type Temperature,
} from "@/metar/decode-temperature";
import { decodeTime, type Time } from "@/metar/decode-time";
import { decodeVisibility, type Visibility } from "@/metar/decode-visibility";
import { decodeWind, type Wind } from "@/metar/decode-wind";

export type Decoded =
  | Time
  | Wind
  | Visibility
  | Clouds
  | HiddenSky
  | ClearSky
  | Temperature
  | Pressure;

/** What a group means, or null if we don't know it. */
export function decodeGroup(group: string): Decoded | null {
  return (
    decodeTime(group) ??
    decodeWind(group) ??
    decodeVisibility(group) ??
    decodeClouds(group) ??
    decodeTemperature(group) ??
    decodePressure(group)
  );
}
```

**Terminal**
```powershell
pnpm typecheck
```

It fails, in `describe.ts`: *Function lacks ending return statement and return type does not include 'undefined'*. That's the `switch` without a `default` from Chapter 2. You added four kinds, and the compiler shows you the one place that doesn't know them yet.

First the tests. Add these to the list in `describe.test.ts`, below `A3000`:

**/tests/unit/describe.test.ts** (part)
```ts
  ["A3000", "Pressure of 30.00 inches of mercury"],
  ["9999", "Visibility of 10 km or more"],
  ["4500", "Visibility of 4.5 km"],
  ["0350", "Visibility of 350 metres"],
  ["0000", "Visibility of less than 50 metres"],
  ["1SM", "Visibility of 1 mile"],
  ["1 1/2SM", "Visibility of 1.5 miles"],
  ["M1/4SM", "Visibility of less than 0.25 miles"],
  ["FEW020", "A few clouds at 2,000 feet"],
  ["SCT020TCU", "Scattered clouds at 2,000 feet, with towering clouds"],
  ["BKN020CB", "Mostly cloudy at 2,000 feet, with thunderclouds"],
  ["OVC000", "Completely cloudy below 100 feet"],
  ["BKN///", "Mostly cloudy at an unknown height"],
  ["VV001", "Sky hidden, and you can look up for 100 feet"],
  ["VV///", "Sky hidden"],
  [
    "CAVOK",
    "Visibility of 10 km or more, and no important clouds or bad weather",
  ],
  ["SKC", "No clouds"],
  ["NSC", "No important clouds"],
  ["NCD", "No clouds detected"],
```

And the sentences:

**/metar/describe.ts**
```ts
import type { ClearSky, Clouds, HiddenSky } from "@/metar/decode-clouds";
import type { Decoded } from "@/metar/decode-group";
import type { Visibility } from "@/metar/decode-visibility";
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

const cloudAmounts: Record<Clouds["amount"], string> = {
  few: "A few clouds",
  scattered: "Scattered clouds",
  broken: "Mostly cloudy",
  overcast: "Completely cloudy",
};

const clearSkies: Record<ClearSky["reason"], string> = {
  "all-ok":
    "Visibility of 10 km or more, and no important clouds or bad weather",
  none: "No clouds",
  unimportant: "No important clouds",
  undetected: "No clouds detected",
};

/** A decoded group as a sentence. */
export function describeDecoded(decoded: Decoded): string {
  switch (decoded.kind) {
    case "wind":
      return describeWind(decoded);
    case "visibility":
      return describeVisibility(decoded);
    case "clouds":
      return describeClouds(decoded);
    case "hidden-sky":
      return describeHiddenSky(decoded);
    case "clear-sky":
      return clearSkies[decoded.reason];
    case "temperature":
      return `${decoded.temperature} °C, with a dew point of ${decoded.dewPoint} °C`;
    case "pressure":
      return decoded.unit === "hPa"
        ? `Pressure of ${decoded.value} hPa`
        : `Pressure of ${decoded.value.toFixed(2)} inches of mercury`;
    case "time":
      return `Reported on day ${decoded.day} at ${twoDigits(decoded.hour)}:${twoDigits(decoded.minute)} UTC`;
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

function describeVisibility({ distance, unit, limit }: Visibility): string {
  const less = limit === "less" ? "less than " : "";
  const more = limit === "more" ? " or more" : "";

  return `Visibility of ${less}${describeDistance(distance, unit)}${more}`;
}

function describeDistance(distance: number, unit: Visibility["unit"]): string {
  if (unit === "mi") return distance === 1 ? "1 mile" : `${distance} miles`;
  return distance < 1000 ? `${distance} metres` : `${distance / 1000} km`;
}

function describeClouds({ amount, height, type }: Clouds): string {
  const special = {
    thunder: ", with thunderclouds",
    towering: ", with towering clouds",
  };

  return `${cloudAmounts[amount]} ${describeHeight(height)}${type ? special[type] : ""}`;
}

function describeHeight(height: number | null): string {
  if (height === null) return "at an unknown height";
  return height === 0 ? "below 100 feet" : `at ${inFeet(height)}`;
}

function describeHiddenSky({ height }: HiddenSky): string {
  if (height === null) return "Sky hidden";
  return height === 0
    ? "Sky hidden, and you can look up for less than 100 feet"
    : `Sky hidden, and you can look up for ${inFeet(height)}`;
}

function inFeet(height: number): string {
  return `${height.toLocaleString("en-US")} feet`;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}
```

**`Record<Clouds["amount"], string>`** does for a list what the `switch` does for the kinds: forget an amount, and it doesn't compile.

**`toLocaleString("en-US")`** makes `2,000` of `2000`. Always name the language. Without it, the computer's own setting decides, and Vercel's computer doesn't have the same one as yours.

### One old test is wrong now

`decode-report.test.ts` uses `CAVOK` as something that your decoder doesn't know. That was true. Change that test:

**/tests/unit/decode-report.test.ts** (part)
```ts
  test("decodes what it knows, and keeps the rest", () => {
    expect(kinds("METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 NOSIG")).toEqual(
      [
        ["291600Z", "time"],
        ["31009KT", "wind"],
        ["CAVOK", "clear-sky"],
        ["23/17", "temperature"],
        ["Q1024", "pressure"],
        ["NOSIG", null],
      ],
    );
  });
```

Run `pnpm test`, and look at your site. `/KJFK` has miles, and `/ENGM` often has clouds.

## Step 6: Is it really right?

Your tests only check what you thought of. The weather service publishes its reports as a table too, with **its own** visibility and clouds in separate columns. So I put your new decoder next to it, for all 5,069 reports:

| | The same | Different |
|---|---|---|
| Visibility, when both have one | 4,678 | 1 |
| Clouds | 2,565 | 21 |
| A hidden sky | 84 | 0 |

I looked at the differences one by one:

- **The visibility:** your decoder is right. The table took the visibility along a runway by mistake.
- **Nearly all the clouds:** the table leaves out clouds with an unknown height, such as `BKN///`. You show them.
- **What you miss:** a typing mistake (`/FEW180`), and three reports with `18KM` instead of `9999`. They say "Not decoded yet", and that's what it's for.

You can do that kind of check with your own code as well: look for a second source that calculated the same thing in another way.

---

## Practice: Two more groups

**1. `AUTO`** is the most common group that's left. It means that a machine made the report, and that nobody looked out of the window.

**2. `110V210`** comes after the wind. The direction changes, between 110 and 210 degrees. The `V` is for *variable*.

Write a decoder and a sentence for both, tests first. `describeWind` already knows how to turn degrees into "the south", so don't write that twice.

<details>
<summary><strong>Reveal the solution</strong></summary>

**/metar/decode-auto.ts**
```ts
export type Auto = { kind: "auto" };

/** "AUTO" means that a machine made the report. */
export function decodeAuto(group: string): Auto | null {
  return group === "AUTO" ? { kind: "auto" } : null;
}
```

**/metar/decode-wind-range.ts**
```ts
export type WindRange = {
  kind: "wind-range";
  from: number;
  to: number;
};

/** "110V210" is a wind that changes between 110 and 210 degrees. */
export function decodeWindRange(group: string): WindRange | null {
  const [, from, to] = /^(\d{3})V(\d{3})$/.exec(group) ?? [];
  if (!from || !to) return null;

  return { kind: "wind-range", from: Number(from), to: Number(to) };
}
```

**/metar/decode-group.ts**
```ts
import { type Auto, decodeAuto } from "@/metar/decode-auto";
import {
  type ClearSky,
  type Clouds,
  decodeClouds,
  type HiddenSky,
} from "@/metar/decode-clouds";
import { decodePressure, type Pressure } from "@/metar/decode-pressure";
import {
  decodeTemperature,
  type Temperature,
} from "@/metar/decode-temperature";
import { decodeTime, type Time } from "@/metar/decode-time";
import { decodeVisibility, type Visibility } from "@/metar/decode-visibility";
import { decodeWind, type Wind } from "@/metar/decode-wind";
import { decodeWindRange, type WindRange } from "@/metar/decode-wind-range";

export type Decoded =
  | Time
  | Auto
  | Wind
  | WindRange
  | Visibility
  | Clouds
  | HiddenSky
  | ClearSky
  | Temperature
  | Pressure;

/** What a group means, or null if we don't know it. */
export function decodeGroup(group: string): Decoded | null {
  return (
    decodeTime(group) ??
    decodeAuto(group) ??
    decodeWind(group) ??
    decodeWindRange(group) ??
    decodeVisibility(group) ??
    decodeClouds(group) ??
    decodeTemperature(group) ??
    decodePressure(group)
  );
}
```

In `describe.ts`, add two cases to the `switch`:

**/metar/describe.ts** (part)
```ts
    case "auto":
      return "Made by a machine, without a person looking";
    case "wind-range":
      return `Direction changes between ${compassPoint(decoded.from)} and ${compassPoint(decoded.to)}`;
```

And take the direction out of `describeWind`:

**/metar/describe.ts** (part)
```ts
function describeWind({ direction, speed, gust, unit }: Wind): string {
  if (speed === 0 && gust === null) return "No wind";

  const from =
    direction === null ? "changing directions" : compassPoint(direction);
  const gusts = gust === null ? "" : `, with gusts of ${withUnit(gust, unit)}`;

  return `Wind from ${from} at ${withUnit(speed, unit)}${gusts}`;
}

function compassPoint(direction: number): string {
  return `the ${compass[Math.round(direction / 45) % 8]} (${direction}°)`;
}
```

The tests go into the list in `describe.test.ts`. They go through `decodeGroup`, so they test the decoder and the sentence together:

**/tests/unit/describe.test.ts** (part)
```ts
  ["NCD", "No clouds detected"],
  ["AUTO", "Made by a machine, without a person looking"],
  [
    "110V210",
    "Direction changes between the east (110°) and the south-west (210°)",
  ],
```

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

- [ ] 151 unit tests pass in 15 files, with the practice included
- [ ] 12 browser tests pass
- [ ] `/FAOR` explains `CAVOK`, or its clouds and visibility
- [ ] `/KJFK` shows miles

### Your README

It says that the decoder reads four things. In `README.md`, change that line:

**/README.md** (part)
```md
- **`metar/`** is the decoder: plain TypeScript, without any framework. It reads the time, wind, visibility, clouds, temperature and pressure. What it doesn't know, it says.
```

Its picture shows the old site too. Stop `pnpm dev`, and start the version that `pnpm test:e2e` just built. That one doesn't have the round button of the development tools:

**Terminal**
```powershell
pnpm start
```

In a second terminal:

**Terminal**
```powershell
pnpm exec playwright screenshot --viewport-size=1200,675 --color-scheme=dark --wait-for-timeout=5000 http://localhost:3000/FAOR docs/plain-metar.png
```

The page now shows the report a moment later than the rest. `--wait-for-timeout` waits for it.

**Terminal**
```powershell
git add -A
```
```powershell
git commit -m "Chapter 7: Clouds and visibility"
```
```powershell
git push -u origin chapter-07-clouds-and-visibility
```

Open a pull request, wait for both checks, look at the preview, and merge.

### After merging

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git tag -a v1.2.0 -m "Decode clouds and visibility"
```
```powershell
git push origin v1.2.0
```

**Your case study** has two lines that are out of date. On a new branch in your portfolio, in `content/case-studies/plain-metar.mdx`:

- "The site reads the time, wind, temperature and pressure" becomes "The site reads the time, wind, visibility, clouds, temperature and pressure"
- "There's still a lot to add: clouds and visibility, and later maybe a map" becomes "There's still a lot to add: rain, snow and fog, and later maybe a map"

---

## Quiz

**1. Why does `decodeVisibility` turn `9999` into 10,000 with `limit: "more"`, instead of leaving that to `describe.ts`?**

<details><summary>Answer</summary>

Because `9999` is a trick of the format, and not a distance. If the decoder passes it on, everybody who uses it has to know the trick. One day you'd make a map of it, and forget.

</details>

**2. What would your site have shown for `1 1/2SM` without Step 2?**

<details><summary>Answer</summary>

"Not decoded yet" for `1`, and "Visibility of 0.5 miles" for `1/2SM`. The first is annoying. The second is wrong, and looks right.

</details>

**3. Somebody adds a fifth amount of clouds to the type. What happens?**

<details><summary>Answer</summary>

`describe.ts` no longer compiles, because `cloudAmounts` misses one. You can't forget it.

</details>

**4. `NSC` and `SKC` both mean that you don't have to worry. Why two different sentences?**

<details><summary>Answer</summary>

`SKC` says that there are no clouds. `NSC` says that there may be some, but none that matter to a pilot. Your decoder translates, and it shouldn't leave out what the report says.

</details>

---

## You've completed Chapter 7

In those 5,069 reports, your decoder understood **55%** of all groups before this chapter. With the practice, it's **93%**, and two out of three reports have no "Not decoded yet" at all, apart from the forecasts and remarks at the end.

When it's merged and live, tell me **"Chapter 7 done"**.

### What could come next

- **Rain, snow and fog:** `-RA`, `BR`, `FZFG`, `+TSRA`. They're built from small pieces, like words, so your decoder learns to read a tiny language
- **`NOSIG`**, `TEMPO` and `BECMG`: what's going to change in the next two hours
- **A map** with all airports

### Recommended reading

- [METAR on Wikipedia](https://en.wikipedia.org/wiki/METAR)
- [Oktas on Wikipedia](https://en.wikipedia.org/wiki/Okta)
- [MDN: String.prototype.match()](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/match)
- [MDN: Map](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Map)
