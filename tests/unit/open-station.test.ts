import { redirect } from "next/navigation";
import { beforeEach, expect, test, vi } from "vitest";
import { openStation } from "@/app/actions";

vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

beforeEach(() => {
  vi.mocked(redirect).mockClear();
});

function search(text: string) {
  const formData = new FormData();
  formData.set("station", text);
  return openStation({ text: "", error: null }, formData);
}

test.each([" faor ", "jnb"])("opens the page of %j", async (text) => {
  await search(text);

  expect(redirect).toHaveBeenCalledWith("/FAOR");
});

test("explains what's wrong, and keeps what was typed", async () => {
  const state = await search("Paris");

  expect(redirect).not.toHaveBeenCalled();
  expect(state.text).toBe("Paris");
  expect(state.error).toContain("three or four characters");
});

test("says so when it doesn't know an airline code", async () => {
  const state = await search("zzz");

  expect(redirect).not.toHaveBeenCalled();
  expect(state.error).toContain("with the code ZZZ");
});
