export type NoChange = { kind: "no-change" };

/** "NOSIG" means that nothing important changes in the next two hours. */
export function decodeNoChange(group: string): NoChange | null {
  return group === "NOSIG" ? { kind: "no-change" } : null;
}
