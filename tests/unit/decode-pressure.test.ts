import { describe, expect, test } from "vitest";
import { decodePressure } from "@/metar/decode-pressure";

describe("decodePressure", () => {
  test.each([
    ["Q1024", 1024, "hPa"],
    ["Q0992", 992, "hPa"],
    ["A2992", 29.92, "inHg"],
    ["A3000", 30, "inHg"],
  ])("%s is %d %s", (group, value, unit) => {
    expect(decodePressure(group)).toEqual({ kind: "pressure", value, unit });
  });

  test.each(["Q////", "Q102", "AUTO", "1024"])(
    "%s isn't a pressure",
    (group) => {
      expect(decodePressure(group)).toBeNull();
    },
  );
});
