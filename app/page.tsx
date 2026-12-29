import { decodeReport } from "@/metar/decode-report";
import { describeDecoded } from "@/metar/describe";

const example = "METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 NOSIG";

export default function Home() {
  const { station, groups } = decodeReport(example);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Plain METAR
      </h1>
      <p className="text-lg">Airport weather reports, in words you can read.</p>
      <section aria-labelledby="example" className="flex flex-col gap-4">
        <h2 id="example" className="text-2xl font-semibold">
          Example: {station}
        </h2>
        <p className="font-mono text-sm">{example}</p>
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
    </main>
  );
}
