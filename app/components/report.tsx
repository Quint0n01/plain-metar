import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Groups } from "@/app/components/groups";
import { getReport } from "@/app/lib/weather";
import { decodeReport, type Change } from "@/metar/decode-report";

const changeTitles: Record<Change["kind"], string> = {
  temporary: "At times, within two hours of this report",
  becoming: "Changing to this, within two hours of this report",
};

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

  const { now, changes, remarks } = decodeReport(result.report);

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight">
          {station}{" "}
          <span className="block text-base font-normal tracking-normal text-foreground/70">
            {result.name}
          </span>
        </h1>
        <p className="font-mono text-sm">{result.report}</p>
      </section>

      <Groups title="Now" groups={now} />

      {changes.map(({ kind, groups }, index) => (
        <Groups key={index} title={changeTitles[kind]} groups={groups} />
      ))}

      {remarks.length > 0 && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-semibold">Remarks</h2>
          <p className="font-mono text-sm">{remarks.join(" ")}</p>
          <p className="text-foreground/70">
            Extra details, mostly for pilots and meteorologists. This site
            doesn&apos;t decode them.
          </p>
        </section>
      )}
    </div>
  );
}
