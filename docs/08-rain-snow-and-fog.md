# Chapter 8: Rain, Snow and Fog

`+TSRA` isn't a code that you look up. It's a tiny sentence: heavy, thunderstorm, rain. In this chapter your decoder learns to read.

## In this chapter…

Here are the topics we'll cover:

- When a list of codes isn't enough, and you need a **grammar**
- Cutting a text into pieces, and checking every piece
- One list that's both your data and your type, with `as const`
- Type guards: teach TypeScript what your check means
- Making sentences from pieces, without strange results

---

## Before you start: notes from your Chapter 7 review

PR #9 is merged, everything is the same as the version that I tested, and all 151 tests run again. You noticed by counting that nine were gone. That was partly my fault: my code block started with a line that was already in your file. In this chapter, new tests get their own files.

---

## Step 1: Branch, and learn the language

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git switch -c chapter-08-rain-snow-and-fog
```

I looked at all 5,081 reports in the world at one moment. There were 51 different weather codes, and one of the rarest was `-FZRASN`. Tomorrow there are others. You can't make a list of them all, but they all follow the same rules:

| | First: how, where or when | Then: what kind | Then: what (one or more) |
|---|---|---|---|
| | *can be missing* | *can be missing* | |
| `-RA` | `-` light | | `RA` rain |
| `+TSRA` | `+` heavy | `TS` thunderstorm | `RA` rain |
| `FZFG` | | `FZ` freezing | `FG` fog |
| `VCSH` | `VC` nearby | `SH` showers | |
| `RERASN` | `RE` recently | | `RA` rain, `SN` snow |

Such a set of rules is called a **grammar**. And every word has exactly two letters, which makes it easy to cut.

The words come from English and French. `BR` is *brume* (mist), `FU` is *fumée* (smoke), and `MI` is *mince* (thin).

## Step 2: One list, two jobs

You need the list of words twice: when the program runs, to check a piece, and in your types, so that the compiler can help you. Don't write it twice. You'll see how in this step, and the whole file is in Step 3.

```ts
const descriptors = ["MI", "PR", "BC", "DR", "BL", "SH", "TS", "FZ"] as const;

export type Descriptor = (typeof descriptors)[number];
```

- Without `as const`, TypeScript sees a list of strings. **With** it, it sees exactly these eight words, and nobody can change them.
- `(typeof descriptors)[number]` means: the type of whatever is in that list. That's `"MI" | "PR" | "BC"` and so on.

Add a word to the list, and the type grows with it.

### Teach TypeScript what your check means

```ts
function isDescriptor(word: string): word is Descriptor {
  return (descriptors as readonly string[]).includes(word);
}
```

`word is Descriptor` makes this a **type guard**. When it returns `true`, TypeScript knows from then on that `word` is one of the eight.

The `as readonly string[]` is needed because TypeScript finds it strange to look for any text in a list of eight words. Here that's exactly what we want.

> **Be careful with type guards.** TypeScript believes you, and doesn't check whether your function is right. That's why the tests are important.

## Step 3: The decoder

First the tests:

**/tests/unit/decode-weather.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { decodeWeather } from "@/metar/decode-weather";

describe("decodeWeather", () => {
  test.each([
    ["RA", { prefix: null, descriptor: null, phenomena: ["RA"] }],
    ["-SN", { prefix: "light", descriptor: null, phenomena: ["SN"] }],
    ["+TSRA", { prefix: "heavy", descriptor: "TS", phenomena: ["RA"] }],
    ["FZFG", { prefix: null, descriptor: "FZ", phenomena: ["FG"] }],
    ["VCSH", { prefix: "nearby", descriptor: "SH", phenomena: [] }],
    ["RERASN", { prefix: "recent", descriptor: null, phenomena: ["RA", "SN"] }],
    ["TS", { prefix: null, descriptor: "TS", phenomena: [] }],
  ])("reads %s", (group, expected) => {
    expect(decodeWeather(group)).toEqual({ kind: "weather", ...expected });
  });

  test.each([
    "",
    "-",
    "FZ", // freezing what?
    "RAXX", // rain, and something that we don't know
    "RAFZ", // the wrong order
    "RAS", // half a word
    "RE//", // the machine doesn't know
    "NOSIG",
    "AUTO",
  ])("%j isn't weather", (group) => {
    expect(decodeWeather(group)).toBeNull();
  });
});
```

**/metar/decode-weather.ts**
```ts
const descriptors = ["MI", "PR", "BC", "DR", "BL", "SH", "TS", "FZ"] as const;

// prettier-ignore
const phenomena = [
  "DZ", "RA", "SN", "SG", "IC", "PL", "GR", "GS", "UP", // falls from the sky
  "BR", "FG", "FU", "VA", "DU", "SA", "HZ", "PY", // hangs in the air
  "PO", "SQ", "FC", "SS", "DS", // the rest
] as const;

export type Descriptor = (typeof descriptors)[number];
export type Phenomenon = (typeof phenomena)[number];

export type Weather = {
  kind: "weather";
  prefix: "light" | "heavy" | "nearby" | "recent" | null;
  descriptor: Descriptor | null;
  phenomena: Phenomenon[];
};

/** "-RA" is light rain, and "+TSRA" is a thunderstorm with heavy rain. */
export function decodeWeather(group: string): Weather | null {
  const [, prefix, letters] =
    /^(\+|-|VC|RE)?((?:[A-Z]{2})+)$/.exec(group) ?? [];
  const words = letters?.match(/../g) ?? [];

  const [first, ...others] = words;
  if (!first) return null;

  const descriptor = isDescriptor(first) ? first : null;
  const things = descriptor ? others : words;

  if (!things.every(isPhenomenon)) return null;
  // Only a thunderstorm and showers can be on their own.
  if (things.length === 0 && descriptor !== "TS" && descriptor !== "SH") {
    return null;
  }

  return {
    kind: "weather",
    prefix: decodePrefix(prefix),
    descriptor,
    phenomena: things,
  };
}

function decodePrefix(prefix: string | undefined): Weather["prefix"] {
  switch (prefix) {
    case "-":
      return "light";
    case "+":
      return "heavy";
    case "VC":
      return "nearby";
    case "RE":
      return "recent";
    default:
      return null;
  }
}

function isDescriptor(word: string): word is Descriptor {
  return (descriptors as readonly string[]).includes(word);
}

function isPhenomenon(word: string): word is Phenomenon {
  return (phenomena as readonly string[]).includes(word);
}
```

Read `decodeWeather` from top to bottom. It does three things:

1. **Cut.** The regular expression takes off the prefix, and checks that the rest has an even number of letters. `/../g` cuts it in pairs.
2. **Check every piece.** Is one of them unknown? Then the answer is `null` for the whole group. "Rain, and something else" sounds helpful, but that something could be hail.
3. **Check the rules.** `FZ` is a word, but "freezing" alone says nothing. Only `TS` and `SH` can stand alone.

**`things.every(isPhenomenon)`** does more than it seems. Because it's a type guard, TypeScript knows after that line that `things` is a list of phenomena, and no longer a list of strings.

**Why is `prefix` one field?** You could make `light`, `nearby` and `recent` three separate ones. Then your type allows "light, nearby and recent", and that doesn't exist. Make types in which nonsense doesn't fit.

> **`// prettier-ignore`** is an exception. Prettier would give every word its own line, and that's 22 lines. In groups, you can see what belongs together.

## Step 4: From pieces to a sentence

You can't just put the words after each other. `+TSRA` would be "Heavy thunderstorm rain". The `+` is about the **rain**, so it has to be "Thunderstorm with heavy rain".

**/tests/unit/describe-weather.test.ts**
```ts
import { expect, test } from "vitest";
import { decodeWeather } from "@/metar/decode-weather";
import { describeWeather } from "@/metar/describe-weather";

test.each([
  ["-RA", "Light rain"],
  ["BR", "Mist"],
  ["SHSNRAGR", "Showers of snow, rain and hail"],
  ["-SHRA", "Light showers of rain"],
  ["VCSH", "Showers nearby"],
  ["TS", "Thunderstorm"],
  ["+TSRA", "Thunderstorm with heavy rain"],
  ["RETSRA", "Recent thunderstorm with rain"],
  ["-FZDZ", "Light freezing drizzle"],
  ["BLSN", "Blowing snow"],
  ["DRSN", "Snow drifting over the ground"],
  ["MIFG", "Shallow fog"],
  ["BCFG", "Patches of fog"],
  ["PRFG", "Fog over a part of the airport"],
  ["UP", "Rain or snow that the machine can't recognise"],
])("%s reads as: %s", (group, expected) => {
  const weather = decodeWeather(group);
  expect(weather && describeWeather(weather)).toBe(expected);
});
```

`describe.ts` is getting long, so the weather gets its own file:

**/metar/describe-weather.ts**
```ts
import type { Phenomenon, Weather } from "@/metar/decode-weather";

const names: Record<Phenomenon, string> = {
  DZ: "drizzle",
  RA: "rain",
  SN: "snow",
  SG: "snow grains",
  IC: "ice crystals",
  PL: "ice pellets",
  GR: "hail",
  GS: "small hail",
  UP: "rain or snow that the machine can't recognise",
  BR: "mist",
  FG: "fog",
  FU: "smoke",
  VA: "volcanic ash",
  DU: "dust",
  SA: "sand",
  HZ: "haze",
  PY: "spray",
  PO: "dust whirls",
  SQ: "squalls",
  FC: "funnel cloud",
  SS: "sandstorm",
  DS: "dust storm",
};

const list = new Intl.ListFormat("en-GB");

/** "+TSRA" as words: "Thunderstorm with heavy rain". */
export function describeWeather(weather: Weather): string {
  const text = combine(weather);

  if (weather.prefix === "nearby") return capitalise(`${text} nearby`);
  if (weather.prefix === "recent") return capitalise(`recent ${text}`);
  return capitalise(text);
}

function combine({ prefix, descriptor, phenomena }: Weather): string {
  const strength = prefix === "light" || prefix === "heavy" ? `${prefix} ` : "";
  const things = list.format(phenomena.map((code) => names[code]));

  switch (descriptor) {
    case null:
      return `${strength}${things}`;
    case "TS":
      return things
        ? `thunderstorm with ${strength}${things}`
        : `${strength}thunderstorm`;
    case "SH":
      return things ? `${strength}showers of ${things}` : `${strength}showers`;
    case "FZ":
      return `${strength}freezing ${things}`;
    case "BL":
      return `${strength}blowing ${things}`;
    case "DR":
      return `${strength}${things} drifting over the ground`;
    case "MI":
      return `${strength}shallow ${things}`;
    case "BC":
      return `${strength}patches of ${things}`;
    case "PR":
      return `${strength}${things} over a part of the airport`;
  }
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
```

- **`Record<Phenomenon, string>`** has a name for every word in your list. Forget one, and it doesn't compile.
- **`Intl.ListFormat`** is part of JavaScript. It makes "rain", "rain and snow", and "rain, snow and hail".
- **`UP`** is *unknown precipitation*. A machine sees that something falls, but not what. We say that, instead of choosing.

Now connect it. In `decode-group.ts`, below the import of `decode-visibility`:

**/metar/decode-group.ts** (part)
```ts
import { decodeWeather, type Weather } from "@/metar/decode-weather";
```

Add it to the type, below `| Visibility`:

**/metar/decode-group.ts** (part)
```ts
  | Weather
```

And to the function, below `decodeVisibility(group) ??`:

**/metar/decode-group.ts** (part)
```ts
    decodeWeather(group) ??
```

`pnpm typecheck` now shows where the sentence is missing. In `describe.ts`, add the import and the case:

**/metar/describe.ts** (part)
```ts
import { describeWeather } from "@/metar/describe-weather";
```

**/metar/describe.ts** (part)
```ts
    case "weather":
      return describeWeather(decoded);
```

**Terminal**
```powershell
pnpm test run
```

## Step 5: Is it really right?

As in Chapter 7, I compared your decoder with the table of the weather service, for all 5,081 reports:

**All of them have the same weather words.** In 29 reports the table writes them in another order, such as `-SN -RA` for `-SNRA`. That's the same weather.

(The table leaves out *recent* weather. You show it.)

And look for your weather. Is it raining nowhere in your list? Search for `KSEA`, `EGPD` or `ENBR`. Those are Seattle, Aberdeen and Bergen, and they're often wet.

---

## Practice: Good news, and very bad news

**1. `NOSIG`** is now the most common group that you don't know. It means *no significant change*: nothing important is going to change in the next two hours. Give it a decoder and a sentence.

After that, **two of your tests need attention**, and only one of them fails. Which one doesn't, and what does it no longer check?

**2. `+FC`** now says "Heavy funnel cloud". But at airports, `+FC` has a meaning of its own: a **tornado**, or a waterspout above the sea. Make the sentence right. `FC` without the `+` stays a funnel cloud.

<details>
<summary><strong>Reveal the solution</strong></summary>

### 1. NOSIG

**/metar/decode-no-change.ts**
```ts
export type NoChange = { kind: "no-change" };

/** "NOSIG" means that nothing important changes in the next two hours. */
export function decodeNoChange(group: string): NoChange | null {
  return group === "NOSIG" ? { kind: "no-change" } : null;
}
```

Connect it in `decode-group.ts`, in the same three places as before:

**/metar/decode-group.ts** (part)
```ts
import { decodeNoChange, type NoChange } from "@/metar/decode-no-change";
```

**/metar/decode-group.ts** (part)
```ts
  | NoChange
```

**/metar/decode-group.ts** (part)
```ts
    decodeNoChange(group) ??
```

**/metar/describe.ts** (part)
```ts
    case "no-change":
      return "No important changes expected in the next two hours";
```

A test in the list of `describe.test.ts`, below the one for `110V210`:

**/tests/unit/describe.test.ts** (part)
```ts
  ["NOSIG", "No important changes expected in the next two hours"],
```

**The test that fails** is in `decode-report.test.ts`. It used `NOSIG` as something unknown. The runway visibility is still unknown, so use that:

**/tests/unit/decode-report.test.ts** (part)
```ts
  test("decodes what it knows, and keeps the rest", () => {
    expect(
      kinds("METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 R03/0600"),
    ).toEqual([
      ["291600Z", "time"],
      ["31009KT", "wind"],
      ["CAVOK", "clear-sky"],
      ["23/17", "temperature"],
      ["Q1024", "pressure"],
      ["R03/0600", null],
    ]);
  });
```

**The test that doesn't fail** is the accessibility test. It checks the colors of `/FAOR`, and your fake Johannesburg had one group with "Not decoded yet": `NOSIG`. Now it has none, so nobody checks that grey text any more. Give the fake report something that you don't decode:

**/tests/e2e/fake-weather.mts** (part)
```ts
    rawOb: "METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 TEMPO TSRA",
```

And let the test say that it needs it, so that this can't happen again:

**/tests/e2e/accessibility.spec.ts** (part)
```ts
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      if (path === "/FAOR") {
        await expect(page.getByText("Not decoded yet").first()).toBeVisible();
      }
```

### 2. A tornado

In `describe-weather.ts`, at the start of `combine`:

**/metar/describe-weather.ts** (part)
```ts
  if (prefix === "heavy" && phenomena.includes("FC")) {
    return "tornado or waterspout";
  }

```

**/tests/unit/describe-weather.test.ts** (part)
```ts
  ["FC", "Funnel cloud"],
  ["+FC", "Tornado or waterspout"],
```

A grammar has exceptions, as in every language. You only find them by reading the rules, because your program can't know.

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

- [ ] 185 unit tests pass in 17 files, with the practice included
- [ ] 12 browser tests pass
- [ ] `/FAOR` explains `NOSIG`

Fewer tests? Then compare the number per file before you look at your code:

**Terminal**
```powershell
pnpm exec vitest run --reporter=verbose
```

In your `README.md`, the decoder can do more now:

**/README.md** (part)
```md
- **`metar/`** is the decoder: plain TypeScript, without any framework. It reads the time, wind, visibility, weather, clouds, temperature and pressure. What it doesn't know, it says.
```

**Terminal**
```powershell
git add -A
```
```powershell
git commit -m "Chapter 8: Rain, snow and fog"
```
```powershell
git push -u origin chapter-08-rain-snow-and-fog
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
git tag -a v1.3.0 -m "Decode rain, snow and fog"
```
```powershell
git push origin v1.3.0
```

**Your case study.** In your portfolio, in `content/case-studies/plain-metar.mdx`:

- "visibility, clouds, temperature and pressure" becomes "visibility, weather, clouds, temperature and pressure"
- "There's still a lot to add: rain, snow and fog, and later maybe a map" becomes "There's still a lot to add: what's going to change in the next hours, and later maybe a map"

---

## Quiz

**1. Why not a list with all codes and their meaning?**

<details><summary>Answer</summary>

Because everything can be combined. With 8 kinds, 22 things and 5 beginnings, there are thousands. A list is only complete until the first storm that you didn't think of.

</details>

**2. `RAXX` gives `null`, although `RA` is rain. Why don't we say "Rain"?**

<details><summary>Answer</summary>

Because you'd leave something out without telling anybody. The visitor thinks that it's the whole story. "Not decoded yet" is honest.

</details>

**3. What does `word is Descriptor` do that `boolean` doesn't?**

<details><summary>Answer</summary>

It tells TypeScript what a `true` means. After the check, `word` has the type `Descriptor`, and you don't need `as` to use it as one.

</details>

**4. The accessibility test stayed green after `NOSIG`. Why is that a problem?**

<details><summary>Answer</summary>

It was green because there was nothing left to check. A test needs the right data, or it only looks as if it protects you.

</details>

---

## You've completed Chapter 8

In those 5,081 reports, your decoder understood **93%** of all groups before this chapter, and now it's **98%**. **Nine out of ten reports** are completely explained, apart from the forecasts and remarks at the end. What's left is mostly slashes, which means that a machine had nothing to say, and visibility along the runway.

When it's merged and live, tell me **"Chapter 8 done"**.

### What could come next

- **`TEMPO` and `BECMG`:** what's going to change. Until now your decoder stops there, but it knows all the groups that come after
- **A map** with all airports
- **The decoder on npm.** It's nearly complete, so it could be useful to other people

### Recommended reading

- [TypeScript: Narrowing](https://www.typescriptlang.org/docs/handbook/2/narrowing.html)
- [TypeScript: Indexed access types](https://www.typescriptlang.org/docs/handbook/2/indexed-access-types.html)
- [MDN: Intl.ListFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/ListFormat)
- [METAR on Wikipedia](https://en.wikipedia.org/wiki/METAR)
