import { NextRequest } from "next/server";
import { expect, test } from "vitest";
import { proxy } from "@/proxy";

function redirectOf(path: string) {
  const response = proxy(new NextRequest(`https://example.com${path}`));
  return response?.headers.get("location");
}

test.each([
  ["/egll", "/EGLL"],
  ["/lhr", "/EGLL"],
  ["/LHR", "/EGLL"],
])("sends %s to %s", (path, expected) => {
  expect(redirectOf(path)).toBe(`https://example.com${expected}`);
});

test.each(["/", "/EGLL", "/ZZZ", "/icon.svg"])("leaves %s alone", (path) => {
  expect(redirectOf(path)).toBeUndefined();
});
