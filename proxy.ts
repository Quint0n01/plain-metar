import { type NextRequest, NextResponse } from "next/server";
import { parseStation } from "@/metar/parse-station";

export function proxy(request: NextRequest) {
  const text = request.nextUrl.pathname.slice(1);
  const station = parseStation(text);

  if (station && station !== text) {
    return NextResponse.redirect(new URL(`/${station}`, request.url));
  }
}

export const config = {
  matcher: "/:station",
};
