import { Report } from "@/app/components/report";

const stations = ["FAOR", "FACT", "FALE"];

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
      {stations.map((station) => (
        <Report key={station} station={station} />
      ))}
    </main>
  );
}
