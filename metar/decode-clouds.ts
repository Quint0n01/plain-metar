export type Clouds = {
  kind: "clouds";
  amount: "few" | "scattered" | "broken" | "overcast";
  /** In feet above the airport. Null when it's unknown. */
  height: number | null;
  type: "thunder" | "towering" | null;
};

export type HiddenSky = {
  kind: "hidden-sky";
  /** How far you can look up, in feet. Null when it's unknown. */
  height: number | null;
};

export type ClearSky = {
  kind: "clear-sky";
  reason: "all-ok" | "none" | "unimportant" | "undetected";
};

const amounts = new Map<string, Clouds["amount"]>([
  ["FEW", "few"],
  ["SCT", "scattered"],
  ["BKN", "broken"],
  ["OVC", "overcast"],
]);

const clearSkies = new Map<string, ClearSky["reason"]>([
  ["CAVOK", "all-ok"],
  ["SKC", "none"],
  ["NSC", "unimportant"],
  ["CLR", "undetected"],
  ["NCD", "undetected"],
]);

/** "BKN020" is mostly cloudy at 2000 feet, and "CLR" is a clear sky. */
export function decodeClouds(
  group: string,
): Clouds | HiddenSky | ClearSky | null {
  const reason = clearSkies.get(group);
  if (reason) return { kind: "clear-sky", reason };

  const [, code, digits, type] =
    /^(FEW|SCT|BKN|OVC|VV)(\d{3}|\/{3})(CB|TCU|\/{3})?$/.exec(group) ?? [];
  if (!code || !digits) return null;

  const height = digits === "///" ? null : Number(digits) * 100;
  const amount = amounts.get(code);
  if (!amount) return { kind: "hidden-sky", height };

  return { kind: "clouds", amount, height, type: decodeType(type) };
}

function decodeType(type: string | undefined): Clouds["type"] {
  if (type === "CB") return "thunder";
  if (type === "TCU") return "towering";
  return null;
}
