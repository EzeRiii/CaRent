export const BOOKING_STATUS = {
  PENDING: "pending", // renter asked, owner hasn't answered
  ACCEPTED: "accepted",
  DECLINED: "declined", // owner said no
  CANCELLED: "cancelled", // renter withdrew, or either side cancelled an accepted trip
  COMPLETED: "completed", // the car came back (marked by the owner or the renter)
};

// What the screens show. "upcoming" and "active" are worked out from the dates of an
// accepted booking (see tripPhase), they are never stored. An accepted booking whose return
// date has passed also shows as completed, even if nobody marked it.
export const BOOKING_LABEL = {
  pending: "Pending",
  accepted: "Accepted",
  upcoming: "Upcoming",
  active: "On the road",
  completed: "Completed",
  declined: "Declined",
  cancelled: "Cancelled",
};
