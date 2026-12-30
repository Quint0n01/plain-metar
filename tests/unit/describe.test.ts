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
  ["9999", "Visibility of 10 km or more"],
  ["4500", "Visibility of 4.5 km"],
  ["0350", "Visibility of 350 metres"],
  ["0000", "Visibility of less than 50 metres"],
  ["1SM", "Visibility of 1 mile"],
  ["1 1/2SM", "Visibility of 1.5 miles"],
  ["M1/4SM", "Visibility of less than 0.25 miles"],
  ["FEW020", "A few clouds at 2,000 feet"],
  ["SCT020TCU", "Scattered clouds at 2,000 feet, with towering clouds"],
  ["BKN020CB", "Mostly cloudy at 2,000 feet, with thunderclouds"],
  ["OVC000", "Completely cloudy below 100 feet"],
  ["BKN///", "Mostly cloudy at an unknown height"],
  ["VV001", "Sky hidden, and you can look up for 100 feet"],
  ["VV///", "Sky hidden"],
  [
    "CAVOK",
    "Visibility of 10 km or more, and no important clouds or bad weather",
  ],
  ["SKC", "No clouds"],
  ["NSC", "No important clouds"],
  ["NCD", "No clouds detected"],
  ["AUTO", "Made by a machine, without a person looking"],
  [
    "110V210",
    "Direction changes between the east (110°) and the south-west (210°)",
  ],
  ["NOSIG", "No important changes expected in the next two hours"],
  ["FM0930", "From 09:30 UTC"],
  ["TL1100", "No later than 11:00 UTC"],
  ["AT1000", "At 10:00 UTC"],
  ["NSW", "No more rain, snow, fog or other important weather"],
])("%s reads as: %s", (group, expected) => {
  const decoded = decodeGroup(group);
  expect(decoded && describeDecoded(decoded)).toBe(expected);
});
