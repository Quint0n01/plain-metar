import { describe, expect, test } from "vitest";
import { decodeReport, type DecodedGroup } from "@/metar/decode-report";

function kinds(groups: DecodedGroup[]) {
  return groups.map(({ group, decoded }) => [group, decoded?.kind ?? null]);
}

describe("decodeReport", () => {
  test("decodes what it knows, and keeps the rest", () => {
    const { now } = decodeReport(
      "METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 R03/0600",
    );

    expect(kinds(now)).toEqual([
      ["291600Z", "time"],
      ["31009KT", "wind"],
      ["CAVOK", "clear-sky"],
      ["23/17", "temperature"],
      ["Q1024", "pressure"],
      ["R03/0600", null],
    ]);
  });

  test("finds the airport", () => {
    expect(decodeReport("METAR FAOR 291600Z").station).toBe("FAOR");
  });

  test("keeps what's coming apart from the weather now", () => {
    const { now, changes } = decodeReport(
      "METAR SOCA 19002KT 9999 TEMPO 2500 SHRA BECMG 07013KT",
    );

    expect(kinds(now)).toEqual([
      ["19002KT", "wind"],
      ["9999", "visibility"],
    ]);
    expect(changes.map(({ kind }) => kind)).toEqual(["temporary", "becoming"]);
    expect(changes.map(({ groups }) => kinds(groups))).toEqual([
      [
        ["2500", "visibility"],
        ["SHRA", "weather"],
      ],
      [["07013KT", "wind"]],
    ]);
  });

  test("doesn't decode the remarks", () => {
    const { now, changes, remarks } = decodeReport(
      "METAR ENTC VRB02KT RMK WIND 2600FT 32003KT TEMPO",
    );

    expect(kinds(now)).toEqual([["VRB02KT", "wind"]]);
    expect(changes).toEqual([]);
    expect(remarks).toEqual(["WIND", "2600FT", "32003KT", "TEMPO"]);
  });

  test("an empty report has no airport and no weather", () => {
    expect(decodeReport("")).toEqual({
      station: null,
      now: [],
      changes: [],
      remarks: [],
    });
  });
});
