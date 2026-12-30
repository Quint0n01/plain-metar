export type Visibility = {
  kind: "visibility";
  distance: number;
  unit: "m" | "mi";
  /** "more" is this distance or more, and "less" is less than this. */
  limit: "more" | "less" | null;
};

/** "0350" is 350 metres, "9999" is 10 km or more, and "1/2SM" is half a mile. */
export function decodeVisibility(group: string): Visibility | null {
  return decodeMetres(group) ?? decodeMiles(group);
}

function decodeMetres(group: string): Visibility | null {
  // NDV: the machine can't see if one direction is worse.
  const [, digits] = /^(\d{4})(?:NDV)?$/.exec(group) ?? [];
  if (!digits) return null;

  const visibility = { kind: "visibility", unit: "m" } as const;
  if (digits === "9999") {
    return { ...visibility, distance: 10000, limit: "more" };
  }
  if (digits === "0000") return { ...visibility, distance: 50, limit: "less" };
  return { ...visibility, distance: Number(digits), limit: null };
}

function decodeMiles(group: string): Visibility | null {
  const [match, less, miles, extra, top, bottom] =
    /^(M)?(?:(\d{1,2})|(?:(\d) )?(\d)\/([1-9]\d?))SM$/.exec(group) ?? [];
  if (!match) return null;

  return {
    kind: "visibility",
    distance: miles
      ? Number(miles)
      : Number(extra ?? 0) + Number(top) / Number(bottom),
    unit: "mi",
    limit: less ? "less" : null,
  };
}
