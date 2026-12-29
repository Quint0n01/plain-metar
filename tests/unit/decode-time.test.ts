import { describe, expect, test } from "vitest";
import { decodeTime } from "@/metar/decode-time";

describe("decodeTime", () => {
  test.each([
    ["291600Z", 29, 16, 0],
    ["010005Z", 1, 0, 5],
  ])("decodes %s", (group, day, hour, minute) => {
    expect(decodeTime(group)).toEqual({ kind: "time", day, hour, minute });
  });

  test.each(["291600", "2916Z", "CAVOK"])("%s isn't a time", (group) => {
    expect(decodeTime(group)).toBeNull();
  });
});
