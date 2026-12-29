import { beforeEach, describe, expect, test, vi } from "vitest";
import { getReport } from "@/app/lib/weather";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getReport", () => {
  test("gives the name and the report", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        { icaoId: "FAOR", name: "Johannesburg", rawOb: "METAR FAOR 291600Z" },
      ]),
    );

    expect(await getReport("FAOR")).toEqual({
      status: "found",
      name: "Johannesburg",
      report: "METAR FAOR 291600Z",
    });
  });

  test("asks for the right airport", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    await getReport("FACT");

    expect(fetchMock.mock.calls[0]?.[0]).toContain("ids=FACT");
  });

  test("an empty answer means that there's no report", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));

    expect(await getReport("ZZZZ")).toEqual({ status: "unknown" });
  });

  test("an error at the service is something else than no report", async () => {
    fetchMock.mockResolvedValue(new Response("Oops", { status: 500 }));

    expect(await getReport("FAOR")).toEqual({ status: "unavailable" });
  });

  test("asks a second time when the first request gets no answer", async () => {
    fetchMock
      .mockRejectedValueOnce(new TypeError("fetch failed"))
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    expect(await getReport("ZZZZ")).toEqual({ status: "unknown" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test("survives when the service can't be reached", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    expect(await getReport("FAOR")).toEqual({ status: "unavailable" });
  });

  test("doesn't trust an answer with a different shape", async () => {
    fetchMock.mockResolvedValue(
      Response.json([{ name: "Johannesburg", raw: "METAR FAOR 291600Z" }]),
    );

    expect(await getReport("FAOR")).toEqual({ status: "unavailable" });
  });
});
