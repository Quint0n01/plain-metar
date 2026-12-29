"use server";

import { redirect } from "next/navigation";
import { parseStation } from "@/metar/parse-station";

export type SearchState = {
  text: string;
  error: string | null;
};

export async function openStation(
  _previous: SearchState,
  formData: FormData,
): Promise<SearchState> {
  const text = String(formData.get("station") ?? "");
  const station = parseStation(text);

  if (!station) return { text, error: explain(text) };

  redirect(`/${station}`);
}

function explain(text: string): string {
  const code = text.trim().toUpperCase();

  return /^[A-Z]{3}$/.test(code)
    ? `${code} looks like an airline code. Weather reports use a code of four characters, such as FAOR.`
    : "An airport code has four characters, such as FAOR.";
}
