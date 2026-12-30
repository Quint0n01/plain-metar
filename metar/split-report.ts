/** Cuts a report into its groups: "FAOR 291600Z" becomes ["FAOR", "291600Z"]. */
export function splitReport(report: string): string[] {
  // American distances can have a space: "1 1/2SM" is one group.
  return report.match(/\d \d\/\d{1,2}SM|\S+/g) ?? [];
}
