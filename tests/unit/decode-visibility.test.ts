import { describe, expect, test } from "vitest";
import { decodeVisibility } from "@/metar/decode-visibility";

describe("decodeVisibility", () => {
  test.each([
    ["0350", { distance: 350, unit: "m", limit: null }],
    ["9999", { distance: 10000, unit: "m", limit: "more" }],
    ["0000", { distance: 50, unit: "m", limit: "less" }],
    ["4500NDV", { distance: 4500, unit: "m", limit: null }],
    ["10SM", { distance: 10, unit: "mi", limit: null }],
    ["1/2SM", { distance: 0.5, unit: "mi", limit: null }],
    ["1 1/2SM", { distance: 1.5, unit: "mi", limit: null }],
    ["M1/4SM", { distance: 0.25, unit: "mi", limit: "less" }],
  ])("decodes %s", (group, expected) => {
    expect(decodeVisibility(group)).toEqual({
      kind: "visibility",
      ...expected,
    });
  });

  test.each(["////", "SM", "////SM", "1/0SM", "0550W", "Q1024", "110V210"])(
    "%s isn't a visibility",
    (group) => {
      expect(decodeVisibility(group)).toBeNull();
    },
  );
});
