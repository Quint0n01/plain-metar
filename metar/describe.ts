import type { ClearSky, Clouds, HiddenSky } from "@/metar/decode-clouds";
import type { Decoded } from "@/metar/decode-group";
import type { Visibility } from "@/metar/decode-visibility";
import { describeWeather } from "@/metar/describe-weather";
import type { Wind } from "@/metar/decode-wind";
import type { ChangeTime } from "@/metar/decode-change-time";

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

const cloudAmounts: Record<Clouds["amount"], string> = {
  few: "A few clouds",
  scattered: "Scattered clouds",
  broken: "Mostly cloudy",
  overcast: "Completely cloudy",
};

const clearSkies: Record<ClearSky["reason"], string> = {
  "all-ok":
    "Visibility of 10 km or more, and no important clouds or bad weather",
  none: "No clouds",
  unimportant: "No important clouds",
  undetected: "No clouds detected",
};

const changeTimes: Record<ChangeTime["when"], string> = {
  from: "From",
  by: "No later than",
  at: "At",
};

/** A decoded group as a sentence. */
export function describeDecoded(decoded: Decoded): string {
  switch (decoded.kind) {
    case "wind":
      return describeWind(decoded);
    case "visibility":
      return describeVisibility(decoded);
    case "weather":
      return describeWeather(decoded);
    case "weather-ends":
      return "No more rain, snow, fog or other important weather";
    case "change-time":
      return `${changeTimes[decoded.when]} ${twoDigits(decoded.hour)}:${twoDigits(decoded.minute)} UTC`;
    case "clouds":
      return describeClouds(decoded);
    case "hidden-sky":
      return describeHiddenSky(decoded);
    case "clear-sky":
      return clearSkies[decoded.reason];
    case "temperature":
      return `${decoded.temperature} °C, with a dew point of ${decoded.dewPoint} °C`;
    case "pressure":
      return decoded.unit === "hPa"
        ? `Pressure of ${decoded.value} hPa`
        : `Pressure of ${decoded.value.toFixed(2)} inches of mercury`;
    case "time":
      return `Reported on day ${decoded.day} at ${twoDigits(decoded.hour)}:${twoDigits(decoded.minute)} UTC`;
    case "auto":
      return "Made by a machine, without a person looking";
    case "wind-range":
      return `Direction changes between ${compassPoint(decoded.from)} and ${compassPoint(decoded.to)}`;
    case "no-change":
      return "No important changes expected in the next two hours";
  }
}

function describeWind({ direction, speed, gust, unit }: Wind): string {
  if (speed === 0 && gust === null) return "No wind";

  const from =
    direction === null ? "changing directions" : compassPoint(direction);
  const gusts = gust === null ? "" : `, with gusts of ${withUnit(gust, unit)}`;

  return `Wind from ${from} at ${withUnit(speed, unit)}${gusts}`;
}

function compassPoint(direction: number): string {
  return `the ${compass[Math.round(direction / 45) % 8]} (${direction}°)`;
}

function withUnit(speed: number, unit: Wind["unit"]): string {
  if (unit === "kt") return speed === 1 ? "1 knot" : `${speed} knots`;
  return speed === 1 ? "1 metre per second" : `${speed} metres per second`;
}

function describeVisibility({ distance, unit, limit }: Visibility): string {
  const less = limit === "less" ? "less than " : "";
  const more = limit === "more" ? " or more" : "";

  return `Visibility of ${less}${describeDistance(distance, unit)}${more}`;
}

function describeDistance(distance: number, unit: Visibility["unit"]): string {
  if (unit === "mi") return distance === 1 ? "1 mile" : `${distance} miles`;
  return distance < 1000 ? `${distance} metres` : `${distance / 1000} km`;
}

function describeClouds({ amount, height, type }: Clouds): string {
  const special = {
    thunder: ", with thunderclouds",
    towering: ", with towering clouds",
  };

  return `${cloudAmounts[amount]} ${describeHeight(height)}${type ? special[type] : ""}`;
}

function describeHeight(height: number | null): string {
  if (height === null) return "at an unknown height";
  return height === 0 ? "below 100 feet" : `at ${inFeet(height)}`;
}

function describeHiddenSky({ height }: HiddenSky): string {
  if (height === null) return "Sky hidden";
  return height === 0
    ? "Sky hidden, and you can look up for less than 100 feet"
    : `Sky hidden, and you can look up for ${inFeet(height)}`;
}

function inFeet(height: number): string {
  return `${height.toLocaleString("en-US")} feet`;
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}
