// One page of a list. A page number that's out of range (an old link, or the list got
// shorter) is moved to the nearest real page.
// Returns { items, page, pageCount, from, to } where from/to are 1-based ("13–24 of 40").
export function paginate(list, page, pageSize) {
  const pageCount = Math.max(1, Math.ceil(list.length / pageSize));
  const current = Math.min(Math.max(1, Math.floor(page) || 1), pageCount);
  const start = (current - 1) * pageSize;
  const items = list.slice(start, start + pageSize);
  return {
    items,
    page: current,
    pageCount,
    from: items.length ? start + 1 : 0,
    to: start + items.length,
  };
}

// The page buttons to show: always the first and last, the current one with a neighbour on
// each side, and "…" for the gaps. 1 2 3 4 5 for short lists; 1 … 6 7 8 … 20 for long ones.
export const GAP = "…";

export function pageNumbers(current, pageCount) {
  if (pageCount <= 7) return Array.from({ length: pageCount }, (_, i) => i + 1);

  const pages = new Set([1, pageCount, current - 1, current, current + 1]);
  // Near either end, show a few more so the row keeps the same length
  if (current <= 3) [2, 3, 4].forEach((n) => pages.add(n));
  if (current >= pageCount - 2) [pageCount - 3, pageCount - 2, pageCount - 1].forEach((n) => pages.add(n));

  const sorted = [...pages].filter((n) => n >= 1 && n <= pageCount).sort((a, b) => a - b);
  const result = [];
  sorted.forEach((n, i) => {
    if (i > 0 && n - sorted[i - 1] > 1) result.push(n - sorted[i - 1] === 2 ? n - 1 : GAP);
    result.push(n);
  });
  return result;
}
