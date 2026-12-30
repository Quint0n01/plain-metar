import { expect, test } from "vitest";
import { decodeChangeTime } from "@/metar/decode-change-time";

test.each(["", "TL", "TL11", "XX1100", "TL1100Z", "1100"])(
  "%j isn't a time",
  (group) => {
    expect(decodeChangeTime(group)).toBeNull();
  },
);
