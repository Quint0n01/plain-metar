import { splitReport } from "@/metar/split-report";

const example = "METAR FAOR 291600Z 31009KT CAVOK 23/17 Q1024 NOSIG";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
        Plain METAR
      </h1>
      <p className="text-lg">Airport weather reports, in words you can read.</p>
      <ul aria-label="Example report" className="flex flex-wrap gap-2">
        {splitReport(example).map((group, index) => (
          <li
            key={index}
            className="rounded-md border border-current/20 px-3 py-1.5 font-mono text-sm"
          >
            {group}
          </li>
        ))}
      </ul>
    </main>
  );
}
