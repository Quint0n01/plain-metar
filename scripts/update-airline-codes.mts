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
