import { splitReport } from "@/metar/split-report";

/** The airport code of a report, or null if there isn't one. */
export function findStation(report: string): string | null {
  const [first, second] = splitReport(report);
  const hasType = first === "METAR" || first === "SPECI";

  return (hasType ? second : first) ?? null;
}
