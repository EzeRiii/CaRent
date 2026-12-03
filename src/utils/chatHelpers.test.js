import { describe, expect, it } from "vitest";
import { getChatCar, getOtherPerson } from "./chatHelpers";

const conversation = {
  ownerId: "o",
  ownerName: "Olivia Owner",
  renterId: "r",
  renterName: "Rey Renter",
  carModel: "Old name",
  carPhotoUrl: "https://old/p.jpg",
  carPricePerDay: 100000,
};

describe("getOtherPerson", () => {
  it("returns the other side of the chat", () => {
    expect(getOtherPerson(conversation, "o")).toEqual({ id: "r", name: "Rey Renter" });
    expect(getOtherPerson(conversation, "r")).toEqual({ id: "o", name: "Olivia Owner" });
  });
});

describe("getChatCar", () => {
  const live = { model: "English Long Bus", photo_url: "https://new/p.jpg", price_per_day: 5800 };

  it("shows the listing as it is now, not the copy saved when the chat opened", () => {
    expect(getChatCar(conversation, live)).toEqual({
      model: "English Long Bus",
      photo: "https://new/p.jpg",
      price: 5800,
    });
  });

  it("doesn't bring back a photo the owner removed", () => {
    expect(getChatCar(conversation, { ...live, photo_url: "" }).photo).toBe("");
  });

  it("falls back to the saved copy when the listing is missing", () => {
    expect(getChatCar(conversation, undefined)).toEqual({
      model: "Old name",
      photo: "https://old/p.jpg",
      price: 100000,
    });
  });
});
