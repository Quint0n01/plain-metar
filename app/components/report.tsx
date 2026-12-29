import { getReport } from "@/app/lib/weather";
import { decodeReport } from "@/metar/decode-report";
import { describeDecoded } from "@/metar/describe";

export async function Report({ station }: { station: string }) {
  const result = await getReport(station);

  if (result.status !== "found") {
    return (
      <section className="flex flex-col gap-2">
        <h2 className="text-2xl font-semibold">{station}</h2>
        <p>
          {result.status === "unknown"
            ? "There's no recent report for this airport."
            : "The weather service doesn't answer. Please try again in a minute."}
        </p>
      </section>
    );
  }

  const { groups } = decodeReport(result.report);

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold">
        {station}{" "}
        <span className="block text-base font-normal text-foreground/70">
          {result.name}
        </span>
      </h2>
      <p className="font-mono text-sm">{result.report}</p>
      <dl className="divide-y divide-current/15 border-y border-current/15">
        {groups.map(({ group, decoded }, index) => (
          <div key={index} className="flex flex-col gap-1 py-3 sm:flex-row">
            <dt className="w-32 shrink-0 font-mono text-sm sm:leading-6">
              {group}
            </dt>
            <dd className={decoded ? "" : "text-foreground/70"}>
              {decoded ? describeDecoded(decoded) : "Not decoded yet"}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
