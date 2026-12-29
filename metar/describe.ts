import type { Decoded } from "@/metar/decode-group";
import type { Wind } from "@/metar/decode-wind";

const compass = [
  "north",
  "north-east",
  "east",
  "south-east",
  "south",
  "south-west",
  "west",
  "north-west",
];

/** A decoded group as a sentence. */
export function describeDecoded(decoded: Decoded): string {
  switch (decoded.kind) {
    case "wind":
      return describeWind(decoded);
    case "temperature":
      return `${decoded.temperature} °C, with a dew point of ${decoded.dewPoint} °C`;
    case "pressure":
      return decoded.unit === "hPa"
        ? `Pressure of ${decoded.value} hPa`
        : `Pressure of ${decoded.value.toFixed(2)} inches of mercury`;
    case "time":
      return `Reported on day ${decoded.day} at ${twoDigits(decoded.hour)}:${twoDigits(decoded.minute)} UTC`;
  }
}

function describeWind({ direction, speed, gust, unit }: Wind): string {
  if (speed === 0 && gust === null) return "No wind";

  const from =
    direction === null
      ? "changing directions"
      : `the ${compass[Math.round(direction / 45) % 8]} (${direction}°)`;
  const gusts = gust === null ? "" : `, with gusts of ${withUnit(gust, unit)}`;

  return `Wind from ${from} at ${withUnit(speed, unit)}${gusts}`;
}

function withUnit(speed: number, unit: Wind["unit"]): string {
  if (unit === "kt") return speed === 1 ? "1 knot" : `${speed} knots`;
  return speed === 1 ? "1 metre per second" : `${speed} metres per second`;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}
