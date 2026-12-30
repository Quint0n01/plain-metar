import { describe, expect, test } from "vitest";
import { decodeClouds } from "@/metar/decode-clouds";

describe("decodeClouds", () => {
  test.each([
    ["FEW020", { amount: "few", height: 2000, type: null }],
    ["SCT005", { amount: "scattered", height: 500, type: null }],
    ["BKN020TCU", { amount: "broken", height: 2000, type: "towering" }],
    ["FEW066CB", { amount: "few", height: 6600, type: "thunder" }],
    ["OVC110///", { amount: "overcast", height: 11000, type: null }],
    ["BKN///", { amount: "broken", height: null, type: null }],
  ])("decodes %s", (group, expected) => {
    expect(decodeClouds(group)).toEqual({ kind: "clouds", ...expected });
  });

  test.each([
    ["VV001", 100],
    ["VV///", null],
  ])("%s means that the sky is hidden", (group, height) => {
    expect(decodeClouds(group)).toEqual({ kind: "hidden-sky", height });
  });

  test.each([
    ["CAVOK", "all-ok"],
    ["SKC", "none"],
    ["NSC", "unimportant"],
    ["CLR", "undetected"],
    ["NCD", "undetected"],
  ])("%s means that the sky is clear", (group, reason) => {
    expect(decodeClouds(group)).toEqual({ kind: "clear-sky", reason });
  });

  test.each(["//////", "BKN", "BKN20", "///TCU", "constructor"])(
    "%s isn't about clouds",
    (group) => {
      expect(decodeClouds(group)).toBeNull();
    },
  );
});
