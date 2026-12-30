import "server-only";
import airlineCodes from "@/data/airline-codes.json";
import { parseStation } from "@/metar/parse-station";

const stations: Record<string, string> = airlineCodes;

/** Turns "jnb" or "faor" into "FAOR", or gives null if we don't know it. */
export function findAirport(text: string): string | null {
  return parseStation(text) ?? stations[text.trim().toUpperCase()] ?? null;
}
