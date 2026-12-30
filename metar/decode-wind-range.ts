export type WindRange = {
  kind: "wind-range";
  from: number;
  to: number;
};

/** "110V210" is a wind that changes between 110 and 210 degrees. */
export function decodeWindRange(group: string): WindRange | null {
  const [, from, to] = /^(\d{3})V(\d{3})$/.exec(group) ?? [];
  if (!from || !to) return null;

  return { kind: "wind-range", from: Number(from), to: Number(to) };
}
