import { auth, loadStorage } from "../config/firebase";
import { friendlyMessage } from "../utils/errors";

const PHOTO_FOLDER = "car-photos";
const PROFILE_PHOTO_FOLDER = "profile-photos";
const ATTACHMENT_FOLDER = "chat-attachments";
const VERIFICATION_FOLDER = "verifications";
const UPLOAD_ERROR = "Photo upload failed. Check your connection and try again.";
const LOGIN_ERROR = "Please log in to upload a file.";
const ATTACHMENT_ERROR = "File upload failed. Check your connection and try again.";
const EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
  "application/msword": "doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
};

// Uploads to {folder}/{uid}/{random}.ext and returns the public URL.
async function uploadPhoto(folder, file, failMessage = UPLOAD_ERROR) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error(LOGIN_ERROR);

  const extension = EXTENSIONS[file.type] ?? "jpg";

  try {
    const { storage, ref, uploadBytes, getDownloadURL } = await loadStorage();
    const photoRef = ref(storage, `${folder}/${uid}/${crypto.randomUUID()}.${extension}`);
    await uploadBytes(photoRef, file, { contentType: file.type });
    return await getDownloadURL(photoRef);
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(failMessage, error), { cause: error });
  }
}

export function uploadCarPhoto(file) {
  return uploadPhoto(PHOTO_FOLDER, file);
}

export function uploadProfilePhoto(file) {
  return uploadPhoto(PROFILE_PHOTO_FOLDER, file);
}

// A file shared in a chat (photo, PDF or Word). It is stored under the conversation, so the
// storage rules can limit it to the two people in that chat. Returns the file's storage
// path (not a link): ask for a link with getChatAttachmentUrl when it needs to be shown.
export async function uploadChatAttachment(file, conversationId) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error(LOGIN_ERROR);

  const extension = EXTENSIONS[file.type] ?? "bin";
  const path = `${ATTACHMENT_FOLDER}/${conversationId}/${uid}/${crypto.randomUUID()}.${extension}`;

  try {
    const { storage, ref, uploadBytes } = await loadStorage();
    await uploadBytes(ref(storage, path), file, { contentType: file.type });
    return path;
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(ATTACHMENT_ERROR, error), { cause: error });
  }
}

// An ID or license for account verification. Private: only the member (and admins in the
// console) can open it. Returns the storage path.
export async function uploadVerificationFile(file, key) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error(LOGIN_ERROR);

  const extension = EXTENSIONS[file.type] ?? "bin";
  const path = `${VERIFICATION_FOLDER}/${uid}/${key}-${crypto.randomUUID()}.${extension}`;

  try {
    const { storage, ref, uploadBytes } = await loadStorage();
    await uploadBytes(ref(storage, path), file, { contentType: file.type });
    return path;
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(ATTACHMENT_ERROR, error), { cause: error });
  }
}

// A link to a chat file. Only works for the two people in that chat.
export async function getChatAttachmentUrl(path) {
  const { storage, ref, getDownloadURL } = await loadStorage();
  return getDownloadURL(ref(storage, path));
}

// Best effort: never throws. Takes a link or a storage path. Links that aren't ours
// (sample cars) are ignored.
export async function deletePhotoByUrl(url) {
  if (!url) return;
  try {
    const { storage, ref, deleteObject } = await loadStorage();
    await deleteObject(ref(storage, url));
  } catch {
    // not a Firebase Storage link, or already deleted
  }
}