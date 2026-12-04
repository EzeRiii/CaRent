import { doc, onSnapshot, serverTimestamp, setDoc } from "firebase/firestore";
import { auth, db } from "../config/firebase";
import { VERIFICATION_STATUS } from "../constants/verification";
import { friendlyMessage } from "../utils/errors";
import { deletePhotoByUrl, uploadVerificationFile } from "./photoService";

// verifications/{uid}: private to the member (and admins in the console).
//   { government_id: Entry, drivers_license: Entry, updated_at }
//   Entry: { status, path, file_name, submitted_at, reviewed_at?, note? }
// Members can only ever set an entry to "pending"; an admin sets "verified" or "rejected".
const COLLECTION = "verifications";
const LOAD_ERROR = "Couldn't load your verification status.";
const SAVE_ERROR = "Couldn't send your document. Check your connection and try again.";

function toDate(value) {
  return typeof value?.toDate === "function" ? value.toDate() : null;
}

function toEntry(raw) {
  if (!raw || typeof raw !== "object") return undefined;
  return {
    status: raw.status,
    path: raw.path ?? "",
    fileName: raw.file_name ?? "",
    note: raw.note ?? "",
    submitted_at: toDate(raw.submitted_at),
    reviewed_at: toDate(raw.reviewed_at),
  };
}

// Calls onChange with { government_id, drivers_license } (entries may be undefined).
export function subscribeToVerification(uid, onChange, onError) {
  return onSnapshot(
    doc(db, COLLECTION, uid),
    (snapshot) => {
      const data = snapshot.data() ?? {};
      onChange({
        government_id: toEntry(data.government_id),
        drivers_license: toEntry(data.drivers_license),
      });
    },
    (error) => {
      console.error(error);
      onError?.(new Error(friendlyMessage(LOAD_ERROR, error), { cause: error }));
    },
  );
}

// Uploads the file, marks the document as waiting for review, then removes the file it replaced.
export async function submitVerificationDoc(key, file, previousPath = "") {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Please log in to upload a document.");

  const path = await uploadVerificationFile(file, key);
  try {
    await setDoc(
      doc(db, COLLECTION, uid),
      {
        [key]: {
          status: VERIFICATION_STATUS.PENDING,
          path,
          file_name: file.name.slice(0, 120),
          submitted_at: serverTimestamp(),
        },
        updated_at: serverTimestamp(),
      },
      // Replace this document's entry whole (a plain merge would keep an old review note),
      // and leave the other document as it is.
      { mergeFields: [key, "updated_at"] },
    );
  } catch (error) {
    console.error(error);
    deletePhotoByUrl(path); // don't leave an orphan file behind
    throw new Error(friendlyMessage(SAVE_ERROR, error), { cause: error });
  }

  if (previousPath && previousPath !== path) deletePhotoByUrl(previousPath);
}
