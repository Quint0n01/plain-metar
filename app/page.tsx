import Link from "next/link";
import { StationSearch } from "@/app/components/station-search";
import { popularStations } from "@/app/lib/stations";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-10 px-6 py-16">
      <header className="flex flex-col gap-4">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Plain METAR
        </h1>
        <p className="text-lg">
          Airport weather reports, in words you can read.
        </p>
      </header>
      <StationSearch />
      <nav aria-labelledby="popular" className="flex flex-col gap-3">
        <h2 id="popular" className="font-medium">
          Or choose one
        </h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {popularStations.map(({ code, name }) => (
            <li key={code}>
              <Link
                href={`/${code}`}
                className="flex justify-between gap-4 rounded-md border border-current/20 px-4 py-3 hover:border-current"
              >
                {name}
                <span className="font-mono text-sm">{code}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </main>
  );
}
