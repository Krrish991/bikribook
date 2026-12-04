import { describe, expect, it } from "vitest";
import { fetchAllPages } from "@/lib/pagination";

describe("fetchAllPages", () => {
  it("keeps fetching full pages until a shorter page is returned", async () => {
    const ranges: Array<[number, number]> = [];
    const rows = await fetchAllPages(async (from, to) => {
      ranges.push([from, to]);
      if (from === 0) return [1, 2];
      if (from === 2) return [3, 4];
      return [5];
    }, 2);

    expect(rows).toEqual([1, 2, 3, 4, 5]);
    expect(ranges).toEqual([[0, 1], [2, 3], [4, 5]]);
  });

  it("returns an empty result when the first page is empty", async () => {
    const fetchPage = async () => [];

    await expect(fetchAllPages(fetchPage, 2)).resolves.toEqual([]);
  });
});