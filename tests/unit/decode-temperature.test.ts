import { describe, expect, test } from "vitest";
import { decodeTemperature } from "@/metar/decode-temperature";

describe("decodeTemperature", () => {
  test.each([
    ["23/17", 23, 17],
    ["03/M08", 3, -8],
    ["M02/M05", -2, -5],
    ["00/M00", 0, 0],
  ])("%s is %d and %d degrees", (group, temperature, dewPoint) => {
    expect(decodeTemperature(group)).toEqual({
      kind: "temperature",
      temperature,
      dewPoint,
    });
  });

  test.each(["Q1024", "//", "2/1", "23/17X", "R24L/550336"])(
    "%s isn't a temperature",
    (group) => {
      expect(decodeTemperature(group)).toBeNull();
    },
  );
});
