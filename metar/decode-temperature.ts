export type Temperature = {
  kind: "temperature";
  temperature: number;
  dewPoint: number;
};

/** "23/M02" is 23 °C, with a dew point of -2 °C. */
export function decodeTemperature(group: string): Temperature | null {
  const [, temperature, dewPoint] = /^(M?\d{2})\/(M?\d{2})$/.exec(group) ?? [];
  if (!temperature || !dewPoint) return null;

  return {
    kind: "temperature",
    temperature: toCelsius(temperature),
    dewPoint: toCelsius(dewPoint),
  };
}

function toCelsius(text: string): number {
  // 0 - 0 is 0, but -0 is a different zero in JavaScript.
  return text.startsWith("M") ? 0 - Number(text.slice(1)) : Number(text);
}
