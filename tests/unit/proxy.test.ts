import { NextRequest } from "next/server";
import { expect, test } from "vitest";
import { proxy } from "@/proxy";

function redirectOf(path: string) {
  const response = proxy(new NextRequest(`https://example.com${path}`));
  return response?.headers.get("location");
}

test("sends small letters to the right address", () => {
  expect(redirectOf("/egll")).toBe("https://example.com/EGLL");
});

test.each(["/", "/EGLL", "/favicon.ico"])("leaves %s alone", (path) => {
  expect(redirectOf(path)).toBeUndefined();
});
