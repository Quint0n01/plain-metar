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

test("opens the page of an airport", async () => {
  await search(" faor ");

  expect(redirect).toHaveBeenCalledWith("/FAOR");
});

test("explains what's wrong, and keeps what was typed", async () => {
  const state = await search("Paris");

  expect(redirect).not.toHaveBeenCalled();
  expect(state.text).toBe("Paris");
  expect(state.error).toContain("four characters");
});

test("recognises the airline code on a ticket", async () => {
  const state = await search(" jnb ");

  expect(redirect).not.toHaveBeenCalled();
  expect(state.error).toMatch(/^JNB looks like an airline code/);
});

test("doesn't call everything an airline code", async () => {
  expect((await search("1a")).error).toContain("four characters, such as");
  expect((await search("1a")).error).not.toContain("airline");
});
