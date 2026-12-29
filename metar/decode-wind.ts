export type Wind = {
  kind: "wind";
  /** Where the wind comes from, in degrees. Null when it keeps changing. */
  direction: number | null;
  speed: number;
  gust: number | null;
  unit: "kt" | "mps";
};

/** "36016G21KT" is 16 knots from 360 degrees, with gusts of 21 knots. */
export function decodeWind(group: string): Wind | null {
  const [, direction, speed, gust, unit] =
    /^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)$/.exec(group) ?? [];
  if (!direction || !speed || !unit) return null;

  return {
    kind: "wind",
    direction: direction === "VRB" ? null : Number(direction),
    speed: Number(speed),
    gust: gust ? Number(gust) : null,
    unit: unit === "KT" ? "kt" : "mps",
  };
}
