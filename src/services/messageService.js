import {
  collection, doc, getDoc, setDoc, updateDoc, writeBatch,
  query, where, orderBy, limit, onSnapshot, increment, serverTimestamp, deleteField,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { validateAttachment, validateMessage } from "../utils/validators";
import { deletePhotoByUrl, uploadChatAttachment } from "./photoService";
import { friendlyMessage } from "../utils/errors";

const CONVERSATIONS = "conversations";
const MESSAGES = "messages";
const MESSAGE_LIMIT = 100; // newest 100 messages per chat

export function buildConversationId(carId, renterId) {
  return `${carId}_${renterId}`;
}

// The rest of the app never sees Firestore Timestamp objects
const toMillis = (value) => (value ? value.toMillis() : null);

function toConversation(id, data) {
  return {
    id,
    carId: data.car_id,
    carModel: data.car_model,
    carPhotoUrl: data.car_photo_url,
    carPricePerDay: data.car_price_per_day,
    ownerId: data.owner_id,
    ownerName: data.owner_name,
    renterId: data.renter_id,
    renterName: data.renter_name,
    lastMessage: data.last_message,
    lastSenderId: data.last_sender_id,
    lastMessageAt: toMillis(data.last_message_at),
    unread: data.unread ?? {},
    // when each person last typed (ms), e.g. { [uid]: 1733300000000 }
    typing: Object.fromEntries(
      Object.entries(data.typing ?? {}).map(([uid, at]) => [uid, toMillis(at)]),
    ),
  };
}

const ATTACHMENT_PREFIX = "chat-attachments/";

// New attachments have a storage `path` (the link is fetched when shown, and only the two
// people in the chat can get one). Older ones have a public `url`. Anything else, such as
// a hand-edited script link, is dropped.
function toAttachment(data) {
  const path =
    typeof data?.path === "string" && data.path.startsWith(ATTACHMENT_PREFIX) ? data.path : "";
  const url =
    typeof data?.url === "string" && data.url.startsWith("https://") ? data.url : "";
  if (!path && !url) return null;
  return { path, url, name: data.name ?? "File", type: data.type ?? "", size: data.size ?? 0 };
}

function toMessage(id, data) {
  return {
    id,
    senderId: data.sender_id,
    text: data.text ?? "",
    attachment: toAttachment(data.attachment),
    createdAt: toMillis(data.created_at),
  };
}

// What the inbox shows as the last message when it has no text
function previewOf(text, file) {
  if (text) return text;
  return file.type.startsWith("image/") ? "Sent a photo" : "Sent a file";
}

const LIVE = { serverTimestamps: "estimate" }; // no null time right after sending

// Finds the chat for this car and renter, or creates it.
// car: { id, model, price_per_day, photo_url, owner_id }   renter: { uid, name }
export async function openConversation(car, renter) {
  if (car.owner_id === renter.uid) {
    throw new Error("You can't message your own listing.");
  }

  const id = buildConversationId(car.id, renter.uid);
  const ref = doc(db, CONVERSATIONS, id);

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) return toConversation(id, existing.data());

    const ownerSnap = await getDoc(doc(db, "users", car.owner_id));
    const data = {
      car_id: car.id,
      car_model: car.model,
      car_photo_url: car.photo_url ?? "",
      car_price_per_day: car.price_per_day,
      owner_id: car.owner_id,
      owner_name: ownerSnap.exists() ? ownerSnap.data().name : "Owner",
      renter_id: renter.uid,
      renter_name: renter.name,
      participants: [car.owner_id, renter.uid],
      last_message: "",
      last_sender_id: "",
      last_message_at: null,
      unread: { [car.owner_id]: 0, [renter.uid]: 0 },
      created_at: serverTimestamp(),
    };
    await setDoc(ref, data);
    return toConversation(id, data);
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage("Couldn't open the chat. Please try again.", error), { cause: error });
  }
}

// sender: { uid }   file: optional File (photo, PDF or Word), sent with or without text
// A new message id, made on this device. Sending with it lets the chat show the message
// straight away and swap it for the saved one when it arrives (same id, no duplicate).
export function newMessageId(conversationId) {
  return doc(collection(doc(db, CONVERSATIONS, conversationId), MESSAGES)).id;
}

// The problem with a message before it's sent, or "" when it can go
export function checkMessage(text, file = null) {
  return validateMessage(text, Boolean(file)) || validateAttachment(file);
}

export async function sendMessage(conversation, sender, text, file = null, messageId = null) {
  const error = checkMessage(text, file);
  if (error) throw new Error(error);

  const trimmed = text.trim();
  const receiverId =
    sender.uid === conversation.ownerId
      ? conversation.renterId
      : conversation.ownerId;

  const conversationRef = doc(db, CONVERSATIONS, conversation.id);
  const messages = collection(conversationRef, MESSAGES);
  const messageRef = messageId ? doc(messages, messageId) : doc(messages);

  // Upload first so a message never points at a file that isn't there
  const path = file ? await uploadChatAttachment(file, conversation.id) : "";

  try {
    // One batch: the message and the chat summary save together or not at all
    const batch = writeBatch(db);
    batch.set(messageRef, {
      sender_id: sender.uid,
      text: trimmed,
      ...(file && { attachment: { path, name: file.name, type: file.type, size: file.size } }),
      created_at: serverTimestamp(),
    });
    batch.update(conversationRef, {
      last_message: file ? previewOf(trimmed, file) : trimmed,
      last_sender_id: sender.uid,
      last_message_at: serverTimestamp(),
      [`unread.${receiverId}`]: increment(1),
    });
    await batch.commit();
  } catch (err) {
    console.error(err);
    if (path) deletePhotoByUrl(path); // don't leave an unused upload behind
    throw new Error(friendlyMessage("Message not sent. Please try again.", err), { cause: err });
  }
}

// Lets the other person see "is typing…". Best effort: it never throws and never blocks sending.
export function setTyping(conversationId, uid, typing) {
  return updateDoc(doc(db, CONVERSATIONS, conversationId), {
    [`typing.${uid}`]: typing ? serverTimestamp() : deleteField(),
  }).catch(() => {});
}

export async function markAsRead(conversationId, uid) {
  await updateDoc(doc(db, CONVERSATIONS, conversationId), {
    [`unread.${uid}`]: 0,
  });
}

// One chat, live. Calls onChange(null) if it doesn't exist. Returns an unsubscribe function.
export function subscribeToConversation(conversationId, onChange, onError) {
  return onSnapshot(
    doc(db, CONVERSATIONS, conversationId),
    (snap) =>
      onChange(snap.exists() ? toConversation(snap.id, snap.data(LIVE)) : null),
    onError
  );
}

// All of a user's chats, newest first. Returns an unsubscribe function.
export function subscribeToConversations(uid, onChange, onError) {
  const q = query(
    collection(db, CONVERSATIONS),
    where("participants", "array-contains", uid)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const conversations = snapshot.docs
        .map((d) => toConversation(d.id, d.data(LIVE)))
        .filter((c) => c.lastMessage) // hide chats where nothing was sent yet
        .sort((a, b) => (b.lastMessageAt ?? 0) - (a.lastMessageAt ?? 0));
      onChange(conversations);
    },
    onError
  );
}

// Messages for one chat, oldest first. Returns an unsubscribe function.
export function subscribeToMessages(conversationId, onChange, onError) {
  const q = query(
    collection(db, CONVERSATIONS, conversationId, MESSAGES),
    orderBy("created_at", "desc"),
    limit(MESSAGE_LIMIT)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const messages = snapshot.docs
        .map((d) => toMessage(d.id, d.data(LIVE)))
        .reverse();
      onChange(messages);
    },
    onError
  );
}