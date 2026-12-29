import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";

// The browser tests use their own weather service.
const serviceUrl =
  process.env.WEATHER_URL ?? "https://aviationweather.gov/api/data/metar";

const responseSchema = z.array(
  z.object({
    rawOb: z.string().min(1),
    name: z.string(),
  }),
);

export type ReportResult =
  | { status: "found"; name: string; report: string }
  | { status: "unknown" }
  | { status: "unavailable" };

/** The latest report of an airport, for example "FAOR". */
export async function getReport(station: string): Promise<ReportResult> {
  "use cache";
  cacheLife({ revalidate: 60, expire: 300 });

  try {
    // The service sometimes doesn't answer. A second try nearly always works.
    const response = await askService(station).catch(() => askService(station));

    if (response.status === 204) return { status: "unknown" };
    if (!response.ok) throw new Error(`Weather: status ${response.status}`);

    const [latest] = responseSchema.parse(await response.json());
    if (!latest) return { status: "unknown" };

    return { status: "found", name: latest.name, report: latest.rawOb };
  } catch (error) {
    console.error(`Couldn't load the report of ${station}:`, error);
    return { status: "unavailable" };
  }
}

function askService(station: string): Promise<Response> {
  const query = new URLSearchParams({ ids: station, format: "json" });

  return fetch(`${serviceUrl}?${query}`, {
    headers: { "User-Agent": "plain-metar" },
    signal: AbortSignal.timeout(3000),
  });
}
