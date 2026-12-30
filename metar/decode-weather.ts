const descriptors = ["MI", "PR", "BC", "DR", "BL", "SH", "TS", "FZ"] as const;

// prettier-ignore
const phenomena = [
    "DZ", "RA", "SN", "SG", "IC", "PL", "GR", "GS", "UP", // falls from the sky
    "BR", "FG", "FU", "VA", "DU", "SA", "HZ", "PY", // hangs in the air
    "PO", "SQ", "FC", "SS", "DS", // the rest
] as const;

export type Descriptor = (typeof descriptors)[number];
export type Phenomenon = (typeof phenomena)[number];

export type Weather = {
  kind: "weather";
  prefix: "light" | "heavy" | "nearby" | "recent" | null;
  descriptor: Descriptor | null;
  phenomena: Phenomenon[];
};

/** "-RA" is light rain, and "+TSRA" is a thunderstorm with heavy rain. */
export function decodeWeather(group: string): Weather | null {
  const [, prefix, letters] =
    /^(\+|-|VC|RE)?((?:[A-Z]{2})+)$/.exec(group) ?? [];
  const words = letters?.match(/../g) ?? [];

  const [first, ...others] = words;
  if (!first) return null;

  const descriptor = isDescriptor(first) ? first : null;
  const things = descriptor ? others : words;

  if (!things.every(isPhenomenon)) return null;
  // Only a thunderstorm and showers can be on their own.
  if (things.length === 0 && descriptor !== "TS" && descriptor !== "SH") {
    return null;
  }

  return {
    kind: "weather",
    prefix: decodePrefix(prefix),
    descriptor,
    phenomena: things,
  };
}

function decodePrefix(prefix: string | undefined): Weather["prefix"] {
  switch (prefix) {
    case "-":
      return "light";
    case "+":
      return "heavy";
    case "VC":
      return "nearby";
    case "RE":
      return "recent";
    default:
      return null;
  }
}

function isDescriptor(word: string): word is Descriptor {
  return (descriptors as readonly string[]).includes(word);
}

function isPhenomenon(word: string): word is Phenomenon {
  return (phenomena as readonly string[]).includes(word);
}
