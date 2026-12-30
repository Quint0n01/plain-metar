export type WeatherEnds = { kind: "weather-ends" };

/** "NSW" means that the rain, snow or fog is going to stop. */
export function decodeWeatherEnds(group: string): WeatherEnds | null {
  return group === "NSW" ? { kind: "weather-ends" } : null;
}
