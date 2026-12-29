/** Cuts a report into its groups: "FAOR 291600Z" becomes ["FAOR", "291600Z"]. */
export function splitReport(report: string): string[] {
  return report.split(/\s+/).filter((group) => group !== "");
}
