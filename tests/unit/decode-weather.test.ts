import { describe, expect, test } from "vitest";
import { decodeWeather } from "@/metar/decode-weather";

describe("decodeWeather", () => {
  test.each([
    ["RA", { prefix: null, descriptor: null, phenomena: ["RA"] }],
    ["-SN", { prefix: "light", descriptor: null, phenomena: ["SN"] }],
    ["+TSRA", { prefix: "heavy", descriptor: "TS", phenomena: ["RA"] }],
    ["FZFG", { prefix: null, descriptor: "FZ", phenomena: ["FG"] }],
    ["VCSH", { prefix: "nearby", descriptor: "SH", phenomena: [] }],
    ["RERASN", { prefix: "recent", descriptor: null, phenomena: ["RA", "SN"] }],
    ["TS", { prefix: null, descriptor: "TS", phenomena: [] }],
  ])("reads %s", (group, expected) => {
    expect(decodeWeather(group)).toEqual({ kind: "weather", ...expected });
  });

  test.each([
    "",
    "-",
    "FZ", // freezing what?
    "RAXX", // rain, and something that we don't know
    "RAFZ", // the wrong order
    "RAS", // half a word
    "RE//", // the machine doesn't know
    "NOSIG",
    "AUTO",
  ])("%j isn't weather", (group) => {
    expect(decodeWeather(group)).toBeNull();
  });
});
