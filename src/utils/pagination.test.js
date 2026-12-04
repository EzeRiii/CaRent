import { describe, expect, it } from "vitest";
import { GAP, pageNumbers, paginate } from "./pagination";

const list = Array.from({ length: 30 }, (_, i) => i + 1);

describe("paginate", () => {
  it("cuts out one page and says which items it holds", () => {
    expect(paginate(list, 2, 12)).toEqual({
      items: list.slice(12, 24),
      page: 2,
      pageCount: 3,
      from: 13,
      to: 24,
    });
  });

  it("keeps the last page short", () => {
    const last = paginate(list, 3, 12);
    expect(last.items).toEqual([25, 26, 27, 28, 29, 30]);
    expect([last.from, last.to]).toEqual([25, 30]);
  });

  it("moves an out-of-range page to the nearest real one", () => {
    expect(paginate(list, 9, 12).page).toBe(3);
    expect(paginate(list, 0, 12).page).toBe(1);
    expect(paginate(list, Number.NaN, 12).page).toBe(1);
  });

  it("has one empty page for an empty list", () => {
    expect(paginate([], 1, 12)).toEqual({ items: [], page: 1, pageCount: 1, from: 0, to: 0 });
  });
});

describe("pageNumbers", () => {
  it("lists every page when there are few", () => {
    expect(pageNumbers(1, 1)).toEqual([1]);
    expect(pageNumbers(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("shortens long lists around the current page", () => {
    expect(pageNumbers(10, 20)).toEqual([1, GAP, 9, 10, 11, GAP, 20]);
  });

  it("shows a few more near the ends", () => {
    expect(pageNumbers(1, 20)).toEqual([1, 2, 3, 4, GAP, 20]);
    expect(pageNumbers(20, 20)).toEqual([1, GAP, 17, 18, 19, 20]);
  });

  it("shows a single missing page instead of a gap", () => {
    expect(pageNumbers(4, 20)).toEqual([1, 2, 3, 4, 5, GAP, 20]);
  });
});
