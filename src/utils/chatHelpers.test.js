import { describe, expect, it } from "vitest";
import {
  canShowSeen,
  findIncomingChats,
  formatChatStamp,
  getChatCar,
  getChatPerson,
  getOtherPerson,
  needsTimeBreak,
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

describe("needsTimeBreak", () => {
  const at = (h, m, d = 4) => new Date(2026, 11, d, h, m).getTime();

  it("starts the chat with a time", () => {
    expect(needsTimeBreak(undefined, at(9, 0))).toBe(true);
  });
  it("adds one after a quiet gap or on a new day", () => {
    expect(needsTimeBreak(at(9, 0), at(9, 10))).toBe(false);
    expect(needsTimeBreak(at(9, 0), at(9, 16))).toBe(true);
    expect(needsTimeBreak(at(23, 55, 3), at(0, 1, 4))).toBe(true);
  });
  it("skips messages that don't have a time yet", () => {
    expect(needsTimeBreak(at(9, 0), null)).toBe(false);
  });
});

describe("formatChatStamp", () => {
  const now = new Date(2026, 11, 4, 16, 0); // Fri Dec 4 2026, 4:00 PM

  it("shows just the time today", () => {
    expect(formatChatStamp(new Date(2026, 11, 4, 9, 5).getTime(), now)).toBe("9:05 AM");
  });
  it("says Yesterday, then the weekday within a week", () => {
    expect(formatChatStamp(new Date(2026, 11, 3, 21, 30).getTime(), now)).toBe("Yesterday 9:30 PM");
    expect(formatChatStamp(new Date(2026, 10, 30, 8, 0).getTime(), now)).toBe("Mon 8:00 AM");
  });
  it("shows the date for older messages, with the year if it's not this year", () => {
    expect(formatChatStamp(new Date(2026, 10, 12, 15, 0).getTime(), now)).toBe("Nov 12, 3:00 PM");
    expect(formatChatStamp(new Date(2025, 10, 12, 15, 0).getTime(), now)).toBe("Nov 12, 2025, 3:00 PM");
  });
});
