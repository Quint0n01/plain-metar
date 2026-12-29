import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getReport } from "@/app/lib/weather";
import { decodeReport } from "@/metar/decode-report";
import { describeDecoded } from "@/metar/describe";

export async function Report({ station }: { station: string }) {
  // Ask at every visit. A saved page could show old weather.
  await connection();
  const result = await getReport(station);

  if (result.status === "unknown") notFound();

  if (result.status === "unavailable") {
    return (
      <section className="flex flex-col gap-2">
        <h1 className="text-4xl font-bold tracking-tight">{station}</h1>
        <p>
          The weather service doesn&apos;t answer. Please try again in a minute.
        </p>
      </section>
    );
  }

  const { groups } = decodeReport(result.report);

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-4xl font-bold tracking-tight">
        {station}{" "}
        <span className="block text-base font-normal tracking-normal text-foreground/70">
          {result.name}
        </span>
      </h1>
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
