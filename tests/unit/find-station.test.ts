import { describe, expect, test } from "vitest";
import { findStation } from "@/metar/find-station";

describe("findStation", () => {
  test.each([
    ["METAR FAOR 291600Z 31009KT", "FAOR"],
    ["SPECI UUEE 291610Z 18003MPS", "UUEE"],
    ["FACT 291600Z 30014KT", "FACT"],
    ["METAR", null],
    ["", null],
  ])("%j gives %j", (report, expected) => {
    expect(findStation(report)).toBe(expected);
  });
});
