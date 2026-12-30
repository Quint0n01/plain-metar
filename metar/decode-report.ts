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
