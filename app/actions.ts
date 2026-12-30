"use server";

import { redirect } from "next/navigation";
import { findAirport } from "@/app/lib/find-airport";

export type SearchState = {
  text: string;
  error: string | null;
};

export async function openStation(
  _previous: SearchState,
  formData: FormData,
): Promise<SearchState> {
  const text = String(formData.get("station") ?? "");
  const station = findAirport(text);

  if (!station) return { text, error: explain(text) };

  redirect(`/${station}`);
}

function explain(text: string): string {
  const code = text.trim().toUpperCase();

  return /^[A-Z]{3}$/.test(code)
    ? `We don't know an airport with the code ${code}. Does it have a code of four characters?`
    : "An airport code has three or four characters, such as JNB or FAOR.";
}
