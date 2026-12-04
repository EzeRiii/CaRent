import { describe, expect, it } from "vitest";
import {
  addDays,
  bookingForChat,
  bookingTotal,
  bookingsToCloseForRemovedCar,
  canChangeStatus,
  completedTripsFor,
  countDays,
  findClash,
  formatDateRange,
  hasDateErrors,
  isTripOver,
  overlaps,
  tripPhase,
  validateBookingDates,
} from "./bookings";

const now = new Date(2026, 11, 4); // 4 Dec 2026
const accepted = (start_date, end_date, extra = {}) => ({ status: "accepted", start_date, end_date, ...extra });

describe("dates and price", () => {
  it("counts days between pick-up and return", () => {
    expect(countDays("2026-12-05", "2026-12-08")).toBe(3);
    expect(countDays("2026-12-30", "2027-01-02")).toBe(3);
    expect(countDays("2026-03-28", "2026-03-30")).toBe(2);
  });

  it("multiplies the daily price", () => {
    expect(bookingTotal(1500, 3)).toBe(4500);
  });

  it("adds days across a year end", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("formats a range, adding the year only when it isn't this year", () => {
    expect(formatDateRange("2026-12-05", "2026-12-08", now)).toBe("Dec 5 \u2013 Dec 8");
    expect(formatDateRange("2027-01-05", "2027-01-08", now)).toBe("Jan 5, 2027 \u2013 Jan 8, 2027");
  });
});

describe("validateBookingDates", () => {
  const check = (start, end, options) => validateBookingDates(start, end, { now, ...options });

  it("accepts a normal range, and a pick-up today", () => {
    expect(check("2026-12-05", "2026-12-06")).toEqual({ start: "", end: "" });
    expect(check("2026-12-04", "2026-12-05").start).toBe("");
  });

  it("rejects the past, empty dates and a return that isn't after pick-up", () => {
    expect(check("2026-12-03", "2026-12-05").start).toBe("Pick today or a later date.");
    expect(check("", "")).toEqual({ start: "Choose a pick-up date.", end: "Choose a return date." });
    expect(check("2026-12-05", "2026-12-05").end).toBe("Return must be after pick-up.");
    expect(check("2026-12-05", "2026-12-04").end).toBe("Return must be after pick-up.");
  });

  it("respects the earliest date the owner allows", () => {
    expect(check("2026-12-06", "2026-12-08", { minStart: "2026-12-10" }).start).toMatch(/isn't free/);
  });

  it("reports whether there is any error", () => {
    expect(hasDateErrors(check("2026-12-05", "2026-12-06"))).toBe(false);
    expect(hasDateErrors(check("", ""))).toBe(true);
  });
});

describe("overlaps and clashes", () => {
  const a = { start_date: "2026-12-05", end_date: "2026-12-08" };

  it("overlaps when trips share a night, not when back to back", () => {
    expect(overlaps(a, { start_date: "2026-12-06", end_date: "2026-12-07" })).toBe(true);
    expect(overlaps(a, { start_date: "2026-12-07", end_date: "2026-12-10" })).toBe(true);
    expect(overlaps(a, { start_date: "2026-12-08", end_date: "2026-12-10" })).toBe(false);
  });

  it("finds an accepted trip on the same car with shared dates", () => {
    const pending = { id: "9", car_id: "c1", status: "pending", start_date: "2026-12-06", end_date: "2026-12-09" };
    const other = { id: "8", car_id: "c1", ...accepted("2026-12-07", "2026-12-10") };
    expect(findClash(pending, [other])?.id).toBe("8");
    expect(findClash(pending, [{ ...other, car_id: "c2" }])).toBeUndefined();
    expect(findClash(pending, [{ ...other, status: "pending" }])).toBeUndefined();
    expect(findClash({ ...pending, status: "accepted" }, [{ ...pending, status: "accepted" }])).toBeUndefined();
  });
});

describe("tripPhase", () => {
  it("works out upcoming, active and completed from the dates", () => {
    expect(tripPhase(accepted("2026-12-05", "2026-12-08"), now)).toBe("upcoming");
    expect(tripPhase(accepted("2026-12-04", "2026-12-08"), now)).toBe("active");
    expect(tripPhase(accepted("2026-12-01", "2026-12-08"), now)).toBe("active");
    expect(tripPhase(accepted("2026-12-01", "2026-12-04"), now)).toBe("completed");
  });

  it("leaves other statuses alone", () => {
    const old = { start_date: "2026-12-01", end_date: "2026-12-02" };
    expect(tripPhase({ status: "pending", ...old }, now)).toBe("pending");
    expect(isTripOver({ status: "pending", ...old }, now)).toBe(false);
    expect(tripPhase({ status: "completed", start_date: "2099-01-01", end_date: "2099-01-05" }, now)).toBe("completed");
  });
});

describe("completedTripsFor", () => {
  const trips = [
    { id: "1", car_id: "c1", renter_id: "u1", ...accepted("2026-11-01", "2026-11-03") },
    { id: "2", car_id: "c1", renter_id: "u1", status: "declined", start_date: "2026-11-01", end_date: "2026-11-03" },
    { id: "3", car_id: "c2", renter_id: "u1", ...accepted("2026-11-01", "2026-11-03") },
    { id: "4", car_id: "c1", renter_id: "u2", ...accepted("2026-11-01", "2026-11-03") },
    { id: "5", car_id: "c1", renter_id: "u1", status: "completed", start_date: "2099-01-01", end_date: "2099-01-02" },
    { id: "6", car_id: "c1", renter_id: "u1", ...accepted("2099-01-01", "2099-01-02") },
  ];

  it("counts only the renter's own finished trips on that car", () => {
    expect(completedTripsFor(trips, "c1", "u1", now).map((b) => b.id)).toEqual(["1", "5"]);
  });
});

describe("bookingForChat", () => {
  const conv = { carId: "c1", renterId: "u1" };
  const b = (id, status, renter_id = "u1") => ({ id, car_id: "c1", renter_id, status });

  it("prefers an open booking, then the latest, ignoring other renters", () => {
    expect(bookingForChat([b("d", "declined"), b("p", "pending")], conv).id).toBe("p");
    expect(bookingForChat([b("d", "declined")], conv).id).toBe("d");
    expect(bookingForChat([b("x", "pending", "u2")], conv)).toBeNull();
    expect(bookingForChat([], conv)).toBeNull();
    expect(bookingForChat([b("p", "pending")], null)).toBeNull();
  });
});

describe("canChangeStatus", () => {
  const bk = (status) => ({ status, owner_id: "o", renter_id: "r" });

  it("lets the owner answer a pending request and the renter withdraw it", () => {
    expect(canChangeStatus(bk("pending"), "o", "accepted")).toBe(true);
    expect(canChangeStatus(bk("pending"), "o", "declined")).toBe(true);
    expect(canChangeStatus(bk("pending"), "r", "accepted")).toBe(false);
    expect(canChangeStatus(bk("pending"), "r", "cancelled")).toBe(true);
    expect(canChangeStatus(bk("pending"), "o", "cancelled")).toBe(false);
  });

  it("lets either side cancel or complete an accepted trip", () => {
    for (const uid of ["o", "r"]) {
      expect(canChangeStatus(bk("accepted"), uid, "cancelled")).toBe(true);
      expect(canChangeStatus(bk("accepted"), uid, "completed")).toBe(true);
    }
  });

  it("never reopens or skips a step, and strangers can do nothing", () => {
    expect(canChangeStatus(bk("pending"), "o", "completed")).toBe(false);
    expect(canChangeStatus(bk("declined"), "o", "accepted")).toBe(false);
    expect(canChangeStatus(bk("completed"), "o", "cancelled")).toBe(false);
    expect(canChangeStatus(bk("accepted"), "o", "accepted")).toBe(false);
    expect(canChangeStatus(bk("pending"), "z", "accepted")).toBe(false);
  });
});

describe("bookingsToCloseForRemovedCar", () => {
  const now = new Date(2026, 11, 10); // Dec 10, 2026
  const b = (id, status, start, end, car = "car1") => ({ id, car_id: car, status, start_date: start, end_date: end });
  const bookings = [
    b("waiting", "pending", "2026-12-20", "2026-12-22"),
    b("upcoming", "accepted", "2026-12-15", "2026-12-18"),
    b("underway", "accepted", "2026-12-09", "2026-12-12"),
    b("finished", "accepted", "2026-12-01", "2026-12-05"),
    b("closed", "cancelled", "2026-12-20", "2026-12-22"),
    b("otherCar", "pending", "2026-12-20", "2026-12-22", "car2"),
  ];

  it("declines waiting requests and cancels trips that haven't started", () => {
    const result = bookingsToCloseForRemovedCar(bookings, "car1", now);
    expect(result.map(({ booking, next }) => [booking.id, next])).toEqual([
      ["waiting", "declined"],
      ["upcoming", "cancelled"],
    ]);
  });

  it("leaves trips under way, finished or closed, and other cars, alone", () => {
    const ids = bookingsToCloseForRemovedCar(bookings, "car1", now).map(({ booking }) => booking.id);
    expect(ids).not.toContain("underway");
    expect(ids).not.toContain("finished");
    expect(ids).not.toContain("closed");
    expect(ids).not.toContain("otherCar");
  });
});
