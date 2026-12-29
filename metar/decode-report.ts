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
