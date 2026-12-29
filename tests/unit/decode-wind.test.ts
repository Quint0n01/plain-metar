import { describe, expect, test } from "vitest";
import { decodeWind } from "@/metar/decode-wind";

describe("decodeWind", () => {
  test.each([
    ["31009KT", { direction: 310, speed: 9, gust: null, unit: "kt" }],
    ["36016G21KT", { direction: 360, speed: 16, gust: 21, unit: "kt" }],
    ["18003MPS", { direction: 180, speed: 3, gust: null, unit: "mps" }],
    ["VRB02KT", { direction: null, speed: 2, gust: null, unit: "kt" }],
    ["00000KT", { direction: 0, speed: 0, gust: null, unit: "kt" }],
  ])("decodes %s", (group, expected) => {
    expect(decodeWind(group)).toEqual({ kind: "wind", ...expected });
  });

  test.each(["/////KT", "31009", "130V190", "9999"])(
    "%s isn't a wind",
    (group) => {
      expect(decodeWind(group)).toBeNull();
    },
  );
});
