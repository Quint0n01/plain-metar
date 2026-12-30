export type Auto = { kind: "auto" };

/** "AUTO" means that a machine made the report. */
export function decodeAuto(group: string): Auto | null {
  return group === "AUTO" ? { kind: "auto" } : null;
}
