export const BOOKING_STATUS = {
  PENDING: "pending", // renter asked, owner hasn't answered
  ACCEPTED: "accepted",
  DECLINED: "declined", // owner said no
  CANCELLED: "cancelled", // renter withdrew, or either side cancelled an accepted trip
};

// What the screens show. "upcoming", "active" and "completed" are worked out from the
// dates of an accepted booking (see tripPhase), they are never stored.
export const BOOKING_LABEL = {
  pending: "Pending",
  accepted: "Accepted",
  upcoming: "Upcoming",
  active: "On the road",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
};
