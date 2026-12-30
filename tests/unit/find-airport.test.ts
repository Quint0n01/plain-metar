import { expect, test } from "vitest";
import { findAirport } from "@/app/lib/find-airport";
import { popularStations } from "@/app/lib/stations";
import airlineCodes from "@/data/airline-codes.json";
import { parseStation } from "@/metar/parse-station";

test.each([
  ["JNB", "FAOR"],
  [" jnb ", "FAOR"],
  ["LHR", "EGLL"],
  ["hnd", "RJTT"],
  ["LUN", "FLKK"],
  ["faor", "FAOR"],
])("%j is %s", (text, expected) => {
  expect(findAirport(text)).toBe(expected);
});

test.each(["", "ZZZ", "Paris", "J B", "constructor"])(
  "doesn't know %j",
  (text) => {
    expect(findAirport(text)).toBeNull();
  },
);

test("every airport in the list has an address on this site", () => {
  const wrong = Object.entries(airlineCodes).filter(
    ([code, station]) =>
      !/^[A-Z]{3}$/.test(code) || parseStation(station) !== station,
  );

  expect(wrong).toEqual([]);
});

test("every airport on the home page has an airline code", () => {
  const known = new Set(Object.values(airlineCodes));

  expect(popularStations.filter(({ code }) => !known.has(code))).toEqual([]);
});
