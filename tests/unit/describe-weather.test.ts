import { expect, test } from "vitest";
import { decodeWeather } from "@/metar/decode-weather";
import { describeWeather } from "@/metar/describe-weather";

test.each([
  ["-RA", "Light rain"],
  ["BR", "Mist"],
  ["SHSNRAGR", "Showers of snow, rain and hail"],
  ["-SHRA", "Light showers of rain"],
  ["VCSH", "Showers nearby"],
  ["TS", "Thunderstorm"],
  ["+TSRA", "Thunderstorm with heavy rain"],
  ["RETSRA", "Recent thunderstorm with rain"],
  ["-FZDZ", "Light freezing drizzle"],
  ["BLSN", "Blowing snow"],
  ["DRSN", "Snow drifting over the ground"],
  ["MIFG", "Shallow fog"],
  ["BCFG", "Patches of fog"],
  ["PRFG", "Fog over a part of the airport"],
  ["UP", "Rain or snow that the machine can't recognise"],
  ["FC", "Funnel cloud"],
  ["+FC", "Tornado or waterspout"],
])("%s reads as: %s", (group, expected) => {
  const weather = decodeWeather(group);
  expect(weather && describeWeather(weather)).toBe(expected);
});
