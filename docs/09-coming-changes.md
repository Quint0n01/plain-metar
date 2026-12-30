# Chapter 9: What's Going to Change

Some reports don't only tell you about now. `TEMPO TSRA` means that there can be a thunderstorm in the next two hours. Your decoder knows all those words already, but it stops just before them. In this chapter it reads on.

## In this chapter…

Here are the topics we'll cover:

- Changing the shape of your data, when a flat list doesn't fit any more
- Letting the compiler show you what a change breaks
- Filling lists while you read, with one variable that points to the right list
- Splitting a component when you need it more than once
- A test from Chapter 8 that now protects you

---

## Before you start: notes from your Chapter 8 review

PR #10 is merged, all 185 unit tests and 12 browser tests pass, and `v1.3.0` is live. There was nothing to fix. Your case study is up to date as well.

---

## Step 1: Branch, and look at the problem

**Terminal**
```powershell
git switch main
```
```powershell
git pull
```
```powershell
git switch -c chapter-09-coming-changes
```

This is a real report from Cayenne, in French Guiana, a bit shortened:

```
METAR SOCA 19002KT 9999 TEMPO 2500 SHRA BECMG 07013KT
```

| Part | Meaning |
|---|---|
| `19002KT 9999` | The weather **now** |
| `TEMPO 2500 SHRA` | *Temporary*: at times, showers and a visibility of 2,500 metres. Each time for less than an hour |
| `BECMG 07013KT` | *Becoming*: the wind is going to change to this, and stays like that |

Such a forecast is about the **two hours** after the report.

Why did we stop at `TEMPO` until now? Because your data is one flat list. If you decode everything in it, the page says "Visibility of 10 km or more" and two lines later "Visibility of 2.5 km", without telling you that one is now and the other is maybe later. The decoder isn't the problem. **The shape of your data is.**

## Step 2: A better shape

A report has three parts, so give the data three parts: `now`, `changes` and `remarks`. There can be more than one change, so that's a list.

First the tests. This replaces the **whole file**:

**/tests/unit/decode-report.test.ts**
```ts
import { describe, expect, test } from "vitest";
import { decodeReport, type DecodedGroup } from "@/metar/decode-report";

function kinds(groups: DecodedGroup[]) {
  return groups.map(({ group, decoded }) => [group, decoded?.kind ?? null]);
}

describe("decodeReport", () => {
  test("decodes what it knows, and keeps the rest", () => {
    const { now } = decodeReport(
      "METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 R03/0600",
    );

    expect(kinds(now)).toEqual([
      ["291600Z", "time"],
      ["31009KT", "wind"],
      ["CAVOK", "clear-sky"],
      ["23/17", "temperature"],
      ["Q1024", "pressure"],
      ["R03/0600", null],
    ]);
  });

  test("finds the airport", () => {
    expect(decodeReport("METAR FAOR 291600Z").station).toBe("FAOR");
  });

  test("keeps what's coming apart from the weather now", () => {
    const { now, changes } = decodeReport(
      "METAR SOCA 19002KT 9999 TEMPO 2500 SHRA BECMG 07013KT",
    );

    expect(kinds(now)).toEqual([
      ["19002KT", "wind"],
      ["9999", "visibility"],
    ]);
    expect(changes.map(({ kind }) => kind)).toEqual(["temporary", "becoming"]);
    expect(changes.map(({ groups }) => kinds(groups))).toEqual([
      [
        ["2500", "visibility"],
        ["SHRA", "weather"],
      ],
      [["07013KT", "wind"]],
    ]);
  });

  test("doesn't decode the remarks", () => {
    const { now, changes, remarks } = decodeReport(
      "METAR ENTC VRB02KT RMK WIND 2600FT 32003KT TEMPO",
    );

    expect(kinds(now)).toEqual([["VRB02KT", "wind"]]);
    expect(changes).toEqual([]);
    expect(remarks).toEqual(["WIND", "2600FT", "32003KT", "TEMPO"]);
  });

  test("an empty report has no airport and no weather", () => {
    expect(decodeReport("")).toEqual({
      station: null,
      now: [],
      changes: [],
      remarks: [],
    });
  });
});
```

And the decoder, also the **whole file**:

**/metar/decode-report.ts**
```ts
import { decodeGroup, type Decoded } from "@/metar/decode-group";
import { findStation } from "@/metar/find-station";
import { splitReport } from "@/metar/split-report";

export type DecodedGroup = { group: string; decoded: Decoded | null };

export type Change = {
  kind: "temporary" | "becoming";
  groups: DecodedGroup[];
};

export type DecodedReport = {
  station: string | null;
  now: DecodedGroup[];
  changes: Change[];
  remarks: string[];
};

/** After these words, a report is about what's going to change. */
const changeWords = new Map<string, Change["kind"]>([
  ["TEMPO", "temporary"],
  ["BECMG", "becoming"],
]);

export function decodeReport(report: string): DecodedReport {
  const station = findStation(report);
  if (station === null) return { station, now: [], changes: [], remarks: [] };

  const all = splitReport(report);
  const groups = all.slice(all.indexOf(station) + 1);

  const end = groups.indexOf("RMK");
  const weather = end === -1 ? groups : groups.slice(0, end);
  const remarks = end === -1 ? [] : groups.slice(end + 1);

  const now: DecodedGroup[] = [];
  const changes: Change[] = [];
  let current = now;

  for (const group of weather) {
    const kind = changeWords.get(group);

    if (kind) {
      current = [];
      changes.push({ kind, groups: current });
    } else {
      current.push({ group, decoded: decodeGroup(group) });
    }
  }

  return { station, now, changes, remarks };
}
```

### One variable that points to a list

Look at `current`. It doesn't hold a copy of a list. It **points** to one.

1. At the start it points to `now`, so every group goes there.
2. At `TEMPO`, you make a new empty list. It goes into `changes`, and `current` points to that same list.
3. The next groups go to `current`, and so they appear inside `changes`.

That's why `now` can be a `const`, although you fill it: `const` means that the *name* always points to the same list, not that the list can't change.

**The remarks come off first.** In remarks, words can mean anything. That's why the test has a `TEMPO` after `RMK`, which must not become a change.

**Terminal**
```powershell
pnpm test run
```

## Step 3: The page

**Terminal**
```powershell
pnpm typecheck
```

There are four errors in `report.tsx`. Read the first one: `groups` doesn't exist any more. The others follow from it. This is why you changed the type and didn't add something next to it. The compiler now knows every place that has to be changed.

You need the same list more than once: for now, and for every change. So it becomes a component:

**/app/components/groups.tsx**
```tsx
import type { DecodedGroup } from "@/metar/decode-report";
import { describeDecoded } from "@/metar/describe";

type GroupsProps = { title: string; groups: DecodedGroup[] };

export function Groups({ title, groups }: GroupsProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">{title}</h2>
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

And the **whole** report component:

**/app/components/report.tsx**
```tsx
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Groups } from "@/app/components/groups";
import { getReport } from "@/app/lib/weather";
import { decodeReport, type Change } from "@/metar/decode-report";

const changeTitles: Record<Change["kind"], string> = {
  temporary: "At times, within two hours of this report",
  becoming: "Changing to this, within two hours of this report",
};

export async function Report({ station }: { station: string }) {
  // Ask at every visit. A saved page could show old weather.
  await connection();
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

  const { now, changes, remarks } = decodeReport(result.report);

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight">
          {station}{" "}
          <span className="block text-base font-normal tracking-normal text-foreground/70">
            {result.name}
          </span>
        </h1>
        <p className="font-mono text-sm">{result.report}</p>
      </section>

      <Groups title="Now" groups={now} />

      {changes.map(({ kind, groups }, index) => (
        <Groups key={index} title={changeTitles[kind]} groups={groups} />
      ))}

      {remarks.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Remarks</h2>
          <p className="font-mono text-sm">{remarks.join(" ")}</p>
          <p className="text-foreground/70">
            Extra details, mostly for pilots and meteorologists. This site
            doesn&apos;t decode them.
          </p>
        </section>
      )}
    </div>
  );
}
```

- **"Within two hours of this report"**, and not "in the next two hours". A report can already be 40 minutes old when somebody reads it.
- **Remarks** had "Not decoded yet" behind every single group. American reports have ten or more. Now they're together in one block, and nothing is hidden.
- **Real headings** (`h2`) help people who use a screen reader: they can jump from "Now" to "Remarks".

**Terminal**
```powershell
pnpm dev
```

Look at `/FAOR`, and at `/KJFK` for the remarks. Only about one in 70 reports has a coming change, so you need some luck to see one. At the time of writing, there were some at `/EHRD` (Rotterdam), `/EDDB` (Berlin) and `/LFPG` (Paris). Is there none? The browser test in the next step always has one.

## Step 4: The browser tests

**Terminal**
```powershell
pnpm test:e2e
```

**Two tests fail**, and that's good news. They're the ones for the colors of `/FAOR`: "Not decoded yet" isn't on the page any more, because your decoder now understands `TEMPO TSRA`. In Chapter 8 you added a line for exactly this. Without it, everything would be green, and nobody would check that grey text.

Give your fake Johannesburg a bit of everything. `//` is a machine that has nothing to say, so that will stay unknown:

**/tests/e2e/fake-weather.mts** (part)
```ts
    rawOb:
      "METAR FAOR 291600Z 31009KT 9999 // SCT040 23/17 Q1024 TEMPO TL1730 TSRA RMK TEST",
```

And a new test at the end of the file:

**/tests/e2e/airports.spec.ts** (part)
```ts
test("shows what's going to change apart from the weather now", async ({
  page,
}) => {
  await page.goto("/FAOR");

  const section = (name: string | RegExp) =>
    page
      .locator("section")
      .filter({ has: page.getByRole("heading", { level: 2, name }) });

  await expect(section("Now")).toContainText("Scattered clouds");
  await expect(section("Now")).not.toContainText("Thunderstorm");
  await expect(section(/^At times/)).toContainText("Thunderstorm with rain");
  await expect(section("Remarks")).toContainText("TEST");
});
```

The second line is the most important one. A thunderstorm that *may* come should never stand under "Now".

---

## Practice: When exactly?

**1. A time.** Some changes say when: `FM0930` (*from*), `TL1100` (*till*) and `AT1000` (*at*). It's always UTC. Write a decoder with tests, and a sentence for each.

Be careful with `TL`. After `TEMPO`, it's when the showers end. After `BECMG`, it's when the change is **finished**, and the new weather stays. Find words that are right for both.

**2. `NSW`** means *no significant weather*, and you only see it after `TEMPO` or `BECMG`: the rain, snow or fog is going to stop. Add that one too.

<details>
<summary><strong>Reveal the solution</strong></summary>

### 1. A time

**/metar/decode-change-time.ts**
```ts
export type ChangeTime = {
  kind: "change-time";
  when: "from" | "by" | "at";
  hour: number;
  minute: number;
};

const words = new Map<string, ChangeTime["when"]>([
  ["FM", "from"],
  ["TL", "by"],
  ["AT", "at"],
]);

/** "TL1100" means: no later than 11:00 UTC. */
export function decodeChangeTime(group: string): ChangeTime | null {
  const [, word, hour, minute] = /^([A-Z]{2})(\d{2})(\d{2})$/.exec(group) ?? [];
  const when = words.get(word ?? "");
  if (!when || !hour || !minute) return null;

  return {
    kind: "change-time",
    when,
    hour: Number(hour),
    minute: Number(minute),
  };
}
```

"Until 11:00" would be wrong after `BECMG`: it sounds as if the new weather ends at 11:00, and that's when it has only just arrived. "No later than" is right for both. I made this mistake myself in the first version of this chapter, and only saw it when I read real reports.

### 2. No more bad weather

**/metar/decode-weather-ends.ts**
```ts
export type WeatherEnds = { kind: "weather-ends" };

/** "NSW" means that the rain, snow or fog is going to stop. */
export function decodeWeatherEnds(group: string): WeatherEnds | null {
  return group === "NSW" ? { kind: "weather-ends" } : null;
}
```

### Connect both

In `decode-group.ts`, add these to the other imports:

**/metar/decode-group.ts** (part)
```ts
import { type ChangeTime, decodeChangeTime } from "@/metar/decode-change-time";
import {
  decodeWeatherEnds,
  type WeatherEnds,
} from "@/metar/decode-weather-ends";
```

Add them to the type, directly below `| Weather`:

**/metar/decode-group.ts** (part)
```ts
  | WeatherEnds
  | ChangeTime
```

And to the function, directly below `decodeWeather(group) ??`:

**/metar/decode-group.ts** (part)
```ts
    decodeWeatherEnds(group) ??
    decodeChangeTime(group) ??
```

In `describe.ts`, add two cases below the one for `"no-change"`:

**/metar/describe.ts** (part)
```ts
    case "weather-ends":
      return "No more rain, snow, fog or other important weather";
    case "change-time":
      return `${changeTimes[decoded.when]} ${twoDigits(decoded.hour)}:${twoDigits(decoded.minute)} UTC`;
```

And above `describeDecoded`, next to the other lists:

**/metar/describe.ts** (part)
```ts
const changeTimes: Record<ChangeTime["when"], string> = {
  from: "From",
  by: "No later than",
  at: "At",
};
```

With its import:

**/metar/describe.ts** (part)
```ts
import type { ChangeTime } from "@/metar/decode-change-time";
```

For the tests, **add** these lines to the list in `describe.test.ts`, below the one for `NOSIG`. Everything that's there stays:

**/tests/unit/describe.test.ts** (part)
```ts
  ["FM0930", "From 09:30 UTC"],
  ["TL1100", "No later than 11:00 UTC"],
  ["AT1000", "At 10:00 UTC"],
  ["NSW", "No more rain, snow, fog or other important weather"],
```

And a small new file for what isn't a time:

**/tests/unit/decode-change-time.test.ts**
```ts
import { expect, test } from "vitest";
import { decodeChangeTime } from "@/metar/decode-change-time";

test.each(["", "TL", "TL11", "XX1100", "TL1100Z", "1100"])(
  "%j isn't a time",
  (group) => {
    expect(decodeChangeTime(group)).toBeNull();
  },
);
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

- [ ] 194 unit tests pass in 18 files, with the practice included
- [ ] 13 browser tests pass
- [ ] `/KJFK` shows its remarks in one block, below the weather

In your `README.md`:

**/README.md** (part)
```md
- **`metar/`** is the decoder: plain TypeScript, without any framework. It reads the time, wind, visibility, weather, clouds, temperature and pressure, and what's going to change in the next two hours. What it doesn't know, it says.
```

The page looks different now, so take a new picture for your README. Stop the dev server first:

**Terminal**
```powershell
pnpm build
```
```powershell
pnpm start
```

And in a **second** terminal:

**Terminal**
```powershell
pnpm exec playwright screenshot --viewport-size=1200,675 --color-scheme=dark --wait-for-timeout=5000 http://localhost:3000/FAOR docs/plain-metar.png
```

Stop `pnpm start` with `Ctrl+C`, and commit:

**Terminal**
```powershell
git add -A
```
```powershell
git commit -m "Chapter 9: What's going to change"
```
```powershell
git push -u origin chapter-09-coming-changes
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
git tag -a v1.4.0 -m "Decode what's going to change"
```
```powershell
git push origin v1.4.0
```

**Your case study.** In your portfolio, in `content/case-studies/plain-metar.mdx`:

- "visibility, weather, clouds, temperature and pressure" becomes "visibility, weather, clouds, temperature and pressure, and what's going to change in the next two hours"
- "There's still a lot to add: what's going to change in the next hours, and later maybe a map" becomes "Later, I might add a map"

---

## Quiz

**1. Why didn't we just remove `TEMPO` from the list of end words?**

<details><summary>Answer</summary>

Then the forecast would stand between the weather of now, and look the same. Every sentence would be right, and the page would still be wrong.

</details>

**2. `current = []` and `changes.push({ kind, groups: current })`. What happens if you push a copy, `[...current]`?**

<details><summary>Answer</summary>

Then every change stays empty. `current` points to one list, and `changes` has another. The groups that come later only go to the first.

</details>

**3. You renamed `groups` to `now`. Why is it good that this broke the page?**

<details><summary>Answer</summary>

Because you had to look at every place that used the old shape. If `groups` still existed, the page would work, and silently leave out the changes.

</details>

**4. Why does the browser test check that "Thunderstorm" is *not* under "Now"?**

<details><summary>Answer</summary>

That's the mistake that would really mislead somebody. A test that only looks for the text on the page would pass, wherever it stands.

</details>

---

## You've completed Chapter 9

I read all 5,163 reports in the world with your new decoder. **Not one group got lost:** put the three parts together again, and you have the report. There were 72 coming changes with 171 groups, and your decoder understands 170 of them. The last one was `5G25KT`, a typing mistake at the airport.

When it's merged and live, tell me **"Chapter 9 done"**.

### What could come next

- **The decoder on npm.** It now reads a whole report, so it could be useful to other people
- **A map** with all airports

### Recommended reading

- [React: Passing props to a component](https://react.dev/learn/passing-props-to-a-component)
- [MDN: const](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Statements/const)
- [Playwright: Locators](https://playwright.dev/docs/locators)
