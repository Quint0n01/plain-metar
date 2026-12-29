export type Pressure = {
  kind: "pressure";
  value: number;
  unit: "hPa" | "inHg";
};

/** "Q1024" is 1024 hPa, and "A2992" is 29.92 inches of mercury. */
export function decodePressure(group: string): Pressure | null {
  const [, type, digits] = /^([QA])(\d{4})$/.exec(group) ?? [];
  if (!type || !digits) return null;

  const value = Number(digits);
  return type === "Q"
    ? { kind: "pressure", value, unit: "hPa" }
    : { kind: "pressure", value: value / 100, unit: "inHg" };
}
