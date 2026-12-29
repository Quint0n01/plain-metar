import { decodePressure, type Pressure } from "@/metar/decode-pressure";
import {
  decodeTemperature,
  type Temperature,
} from "@/metar/decode-temperature";
import { decodeTime, type Time } from "@/metar/decode-time";
import { decodeWind, type Wind } from "@/metar/decode-wind";

export type Decoded = Time | Wind | Temperature | Pressure;

/** What a group means, or null if we don't know it. */
export function decodeGroup(group: string): Decoded | null {
  return (
    decodeTime(group) ??
    decodeWind(group) ??
    decodeTemperature(group) ??
    decodePressure(group)
  );
}
