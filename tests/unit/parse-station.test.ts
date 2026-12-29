import { describe, expect, test } from "vitest";
import { parseStation } from "@/metar/parse-station";

describe("parseStation", () => {
  test.each([
    ["FAOR", "FAOR"],
    ["faor", "FAOR"],
    ["  Fact ", "FACT"],
    ["k1v4", "K1V4"],
  ])("%j becomes %s", (text, expected) => {
    expect(parseStation(text)).toBe(expected);
  });

  test.each(["", "JNB", "FAORX", "1ABC", "FA R", "FAOR,FACT", "../x"])(
    "%j isn't an airport code",
    (text) => {
      expect(parseStation(text)).toBeNull();
    },
  );
});
