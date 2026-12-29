import { describe, expect, test } from "vitest";
import { splitReport } from "@/metar/split-report";

describe("splitReport", () => {
  test("cuts a report into its groups", () => {
    expect(splitReport("METAR FAOR 291600Z 31009KT")).toEqual([
      "METAR",
      "FAOR",
      "291600Z",
      "31009KT",
    ]);
  });

  test("ignores extra spaces and line breaks", () => {
    expect(splitReport("  FAOR  291600Z\n31009KT ")).toEqual([
      "FAOR",
      "291600Z",
      "31009KT",
    ]);
  });

  test("an empty report has no groups", () => {
    expect(splitReport("")).toEqual([]);
  });
});
