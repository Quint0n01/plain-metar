import { type Auto, decodeAuto } from "@/metar/decode-auto";
import {
  type ClearSky,
  type Clouds,
  decodeClouds,
  type HiddenSky,
} from "@/metar/decode-clouds";
import { decodePressure, type Pressure } from "@/metar/decode-pressure";
import {
  decodeTemperature,
  type Temperature,
} from "@/metar/decode-temperature";
import { decodeTime, type Time } from "@/metar/decode-time";
import { decodeVisibility, type Visibility } from "@/metar/decode-visibility";
import { decodeWeather, type Weather } from "@/metar/decode-weather";
import { decodeWind, type Wind } from "@/metar/decode-wind";
import { decodeWindRange, type WindRange } from "@/metar/decode-wind-range";
import { decodeNoChange, type NoChange } from "@/metar/decode-no-change";

export type Decoded =
  | Time
  | Auto
  | Wind
  | WindRange
  | Visibility
  | Weather
  | Clouds
  | HiddenSky
  | ClearSky
  | Temperature
  | Pressure
  | NoChange;

/** What a group means, or null if we don't know it. */
export function decodeGroup(group: string): Decoded | null {
  return (
    decodeTime(group) ??
    decodeAuto(group) ??
    decodeWind(group) ??
    decodeWindRange(group) ??
    decodeVisibility(group) ??
    decodeWeather(group) ??
    decodeClouds(group) ??
    decodeTemperature(group) ??
    decodePressure(group) ??
    decodeNoChange(group)
  );
}
