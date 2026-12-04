import { describe, expect, it } from "vitest";
import {
  canShowSeen,
  findIncomingChats,
  getChatCar,
  getChatPerson,
  getOtherPerson,
  normalizeChatPrivacy,
  unreadCounts,
} from "./chatHelpers";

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

describe("normalizeChatPrivacy", () => {
  it("defaults to sharing for people who never opened Settings", () => {
    expect(normalizeChatPrivacy(undefined)).toEqual({ show_seen: true, show_typing: true });
    expect(normalizeChatPrivacy({})).toEqual({ show_seen: true, show_typing: true });
  });

  it("turns off only what was explicitly turned off", () => {
    expect(normalizeChatPrivacy({ show_seen: false })).toEqual({ show_seen: false, show_typing: true });
    expect(normalizeChatPrivacy({ show_typing: false })).toEqual({ show_seen: true, show_typing: false });
  });
});

describe("canShowSeen", () => {
  it("needs both people to share", () => {
    expect(canShowSeen({ show_seen: true }, { show_seen: true })).toBe(true);
    expect(canShowSeen({ show_seen: false }, { show_seen: true })).toBe(false);
    expect(canShowSeen({ show_seen: true }, { show_seen: false })).toBe(false);
  });

  it("stays hidden while the other profile hasn't loaded", () => {
    expect(canShowSeen({ show_seen: true }, null)).toBe(false);
  });
});

describe("getChatPerson", () => {
  it("is the renter for the owner and the owner for the renter", () => {
    expect(getChatPerson(conversation, "o", undefined)).toEqual({ id: "r", name: "Rey Renter", photoUrl: "" });
    expect(getChatPerson(conversation, "r", undefined)).toEqual({ id: "o", name: "Olivia Owner", photoUrl: "" });
  });

  it("uses their current profile name and photo", () => {
    const profile = { name: "Rey Santos", photo_url: "https://x/rey.jpg" };
    expect(getChatPerson(conversation, "o", profile)).toEqual({ id: "r", name: "Rey Santos", photoUrl: "https://x/rey.jpg" });
  });

  it("keeps the saved name when the profile has none", () => {
    expect(getChatPerson(conversation, "o", { name: "  ", photo_url: "" }).name).toBe("Rey Renter");
    expect(getChatPerson(conversation, "o", null).name).toBe("Rey Renter");
  });
});

describe("findIncomingChats", () => {
  const chat = (id, unread, lastSenderId = "them") => ({ id, unread: { me: unread }, lastSenderId });

  it("finds chats whose unread count went up", () => {
    const before = unreadCounts([chat("a", 0), chat("b", 2)], "me");
    expect(findIncomingChats(before, [chat("a", 1), chat("b", 2)], "me")).toEqual(["a"]);
  });

  it("counts a brand-new chat with a message", () => {
    expect(findIncomingChats({ a: 0 }, [chat("new", 1), chat("a", 0)], "me")).toEqual(["new"]);
  });

  it("ignores chats that were read or where I sent the last message", () => {
    expect(findIncomingChats({ a: 3 }, [chat("a", 0)], "me")).toEqual([]);
    expect(findIncomingChats({ a: 0 }, [chat("a", 1, "me")], "me")).toEqual([]);
  });
});
