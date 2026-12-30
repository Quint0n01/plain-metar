import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-4 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">No report found</h1>
      <p>
        Airport codes have three or four characters, such as JNB or FAOR for
        Johannesburg. Is yours right? Then this airport has no recent report.
        Some small airports don&apos;t send one at night.
      </p>
      <Link href="/" className="underline underline-offset-4">
        Search another airport
      </Link>
    </main>
  );
}
