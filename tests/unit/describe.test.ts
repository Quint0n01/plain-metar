import { expect, test } from "vitest";
import { decodeGroup } from "@/metar/decode-group";
import { describeDecoded } from "@/metar/describe";

test.each([
  ["010005Z", "Reported on day 1 at 00:05 UTC"],
  ["31009KT", "Wind from the north-west (310°) at 9 knots"],
  [
    "36016G21KT",
    "Wind from the north (360°) at 16 knots, with gusts of 21 knots",
  ],
  ["18003MPS", "Wind from the south (180°) at 3 metres per second"],
  ["02001KT", "Wind from the north (20°) at 1 knot"],
  ["VRB02KT", "Wind from changing directions at 2 knots"],
  ["00000KT", "No wind"],
  ["M02/M05", "-2 °C, with a dew point of -5 °C"],
  ["Q1024", "Pressure of 1024 hPa"],
  ["A3000", "Pressure of 30.00 inches of mercury"],
])("%s reads as: %s", (group, expected) => {
  const decoded = decodeGroup(group);
  expect(decoded && describeDecoded(decoded)).toBe(expected);
});
