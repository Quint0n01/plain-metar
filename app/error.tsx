"use client";

import { useEffect } from "react";

type ErrorProps = {
  error: unknown;
  retry: () => void;
};

export default function ErrorPage({ error, retry }: ErrorProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-start justify-center gap-4 px-6 py-16">
      <h1 className="text-4xl font-bold tracking-tight">
        Something went wrong
      </h1>
      <p>This page hit an unexpected problem.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-md border border-current px-4 py-2 font-medium"
      >
        Try again
      </button>
    </main>
  );
}
