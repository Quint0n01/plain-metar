import type { Phenomenon, Weather } from "@/metar/decode-weather";

const names: Record<Phenomenon, string> = {
  DZ: "drizzle",
  RA: "rain",
  SN: "snow",
  SG: "snow grains",
  IC: "ice crystals",
  PL: "ice pellets",
  GR: "hail",
  GS: "small hail",
  UP: "rain or snow that the machine can't recognise",
  BR: "mist",
  FG: "fog",
  FU: "smoke",
  VA: "volcanic ash",
  DU: "dust",
  SA: "sand",
  HZ: "haze",
  PY: "spray",
  PO: "dust whirls",
  SQ: "squalls",
  FC: "funnel cloud",
  SS: "sandstorm",
  DS: "dust storm",
};

const list = new Intl.ListFormat("en-GB");

/** "+TSRA" as words: "Thunderstorm with heavy rain". */
export function describeWeather(weather: Weather): string {
  const text = combine(weather);

  if (weather.prefix === "nearby") return capitalise(`${text} nearby`);
  if (weather.prefix === "recent") return capitalise(`recent ${text}`);
  return capitalise(text);
}

function combine({ prefix, descriptor, phenomena }: Weather): string {
  if (prefix === "heavy" && phenomena.includes("FC")) {
    return "tornado or waterspout";
  }

  const strength = prefix === "light" || prefix === "heavy" ? `${prefix} ` : "";
  const things = list.format(phenomena.map((code) => names[code]));

  switch (descriptor) {
    case null:
      return `${strength}${things}`;
    case "TS":
      return things
        ? `thunderstorm with ${strength}${things}`
        : `${strength}thunderstorm`;
    case "SH":
      return things ? `${strength}showers of ${things}` : `${strength}showers`;
    case "FZ":
      return `${strength}freezing ${things}`;
    case "BL":
      return `${strength}blowing ${things}`;
    case "DR":
      return `${strength}${things} drifting over the ground`;
    case "MI":
      return `${strength}shallow ${things}`;
    case "BC":
      return `${strength}patches of ${things}`;
    case "PR":
      return `${strength}${things} over a part of the airport`;
  }
}

function capitalise(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
