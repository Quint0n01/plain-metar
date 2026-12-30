import { type NextRequest, NextResponse } from "next/server";
import { findAirport } from "@/app/lib/find-airport";

export function proxy(request: NextRequest) {
  const text = request.nextUrl.pathname.slice(1);
  const station = findAirport(text);

  if (station && station !== text) {
    return NextResponse.redirect(new URL(`/${station}`, request.url));
  }
}

export const config = {
  matcher: "/:station",
};
