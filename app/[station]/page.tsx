import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Report } from "@/app/components/report";
import { popularStations } from "@/app/lib/stations";
import { parseStation } from "@/metar/parse-station";

// Wait for the complete page. Otherwise Vercel never refreshes it.
export const ensureStatic = "navigation";

export function generateStaticParams() {
  return popularStations.map(({ code }) => ({ station: code }));
}

export async function generateMetadata({
  params,
}: PageProps<"/[station]">): Promise<Metadata> {
  const { station } = await params;
  return { title: `${station} | Plain METAR` };
}

export default async function StationPage({ params }: PageProps<"/[station]">) {
  const { station } = await params;
  if (parseStation(station) !== station) notFound();

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-10 px-6 py-16">
      <Link href="/" className="underline underline-offset-4">
        Search another airport
      </Link>
      <Report station={station} />
    </main>
  );
}
