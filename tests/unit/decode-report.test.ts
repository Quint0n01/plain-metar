import { describe, expect, test } from "vitest";
import { decodeReport } from "@/metar/decode-report";

function kinds(report: string) {
  return decodeReport(report).groups.map(({ group, decoded }) => [
    group,
    decoded?.kind ?? null,
  ]);
}

describe("decodeReport", () => {
  test("decodes what it knows, and keeps the rest", () => {
    expect(kinds("METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 NOSIG")).toEqual(
      [
        ["291600Z", "time"],
        ["31009KT", "wind"],
        ["CAVOK", "clear-sky"],
        ["23/17", "temperature"],
        ["Q1024", "pressure"],
        ["NOSIG", null],
      ],
    );
  });

  test("finds the airport", () => {
    expect(decodeReport("METAR FAOR 291600Z").station).toBe("FAOR");
  });

  test.each(["RMK", "TEMPO", "BECMG"])("stops decoding after %s", (word) => {
    expect(kinds(`METAR ENTC VRB02KT ${word} 32003KT`)).toEqual([
      ["VRB02KT", "wind"],
      [word, null],
      ["32003KT", null],
    ]);
  });

  test("an empty report has no airport and no groups", () => {
    expect(decodeReport("")).toEqual({ station: null, groups: [] });
  });
});
