import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  deleteUser,
  sendPasswordResetEmail,
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
} from "firebase/auth";
import { deleteField, doc, getDoc, setDoc, serverTimestamp, updateDoc } from "firebase/firestore";
import { auth, db } from "../config/firebase";
import { deletePhotoByUrl, uploadProfilePhoto } from "./photoService";
import { friendlyMessage } from "../utils/errors";
import { normalizeChatPrivacy } from "../utils/chatHelpers";

const USERS_COLLECTION = "users";

// Pages never see Firebase error codes, only these messages
const AUTH_ERROR_MESSAGES = {
  "auth/email-already-in-use": "This email is already registered. Try logging in.",
  "auth/invalid-email": "Enter a valid email address.",
  "auth/weak-password": "Password is too weak. Use at least 6 characters.",
  "auth/invalid-credential": "Incorrect email or password.",
  "auth/user-not-found": "Incorrect email or password.",
  "auth/wrong-password": "Incorrect email or password.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
  "auth/network-request-failed": "Network error. Check your connection and try again.",
  "auth/requires-recent-login": "For your security, please log out and log in again, then try once more.",
};

function toFriendlyError(error) {
  const message = AUTH_ERROR_MESSAGES[error.code];
  if (!message) console.error(error); // unknown error: keep details for debugging
  return new Error(message || "Something went wrong. Please try again.");
}

const PROFILE_SAVE_ERROR = "Couldn't save your profile. Please try again.";

function toDate(value) {
  if (value instanceof Date) return value;
  return typeof value?.toDate === "function" ? value.toDate() : null;
}

// The user object the rest of the app sees (no Firebase types leak out).
// The email comes from Firebase Auth: it is never stored in the public profile document.
function toProfile(uid, data, email = auth.currentUser?.email ?? "") {
  return {
    uid,
    name: data.name ?? "",
    email,
    city: data.city ?? "",
    bio: data.bio ?? "",
    photo_url: data.photo_url ?? "",
    chat_privacy: normalizeChatPrivacy(data.chat_privacy),
    created_at: toDate(data.created_at),
  };
}

function fallbackProfile(user) {
  return {
    uid: user.uid,
    name: user.displayName || "",
    email: user.email,
    city: "",
    bio: "",
    photo_url: user.photoURL || "",
    chat_privacy: normalizeChatPrivacy(null),
    created_at: user.metadata?.creationTime ? new Date(user.metadata.creationTime) : null,
  };
}

// True while register() is running, so the listener doesn't read a half-made profile
let registrationInProgress = false;

export async function getUserProfile(uid) {
  const ref = doc(db, USERS_COLLECTION, uid);
  const snapshot = await getDoc(ref);
  if (!snapshot.exists()) return null;
  const data = snapshot.data();
  // Older accounts saved their email in this public document: take it out (best effort)
  if ("email" in data && auth.currentUser?.uid === uid) {
    updateDoc(ref, { email: deleteField() }).catch(() => {});
  }
  return toProfile(uid, data);
}

export async function register({ name, email, password }) {
  registrationInProgress = true;
  try {
    const { user } = await createUserWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );

    // Public profile: no email here (anyone can read this document)
    const profileData = {
      name: name.trim(),
      created_at: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, USERS_COLLECTION, user.uid), profileData);
      await updateProfile(user, { displayName: name.trim() });
    } catch (error) {
      // Roll back so we don't leave an account with no profile
      await deleteUser(user).catch(() => {});
      throw error;
    }

    return toProfile(user.uid, { ...profileData, created_at: new Date() }, user.email);
  } catch (error) {
    throw toFriendlyError(error);
  } finally {
    registrationInProgress = false;
  }
}

export async function login({ email, password }) {
  try {
    const { user } = await signInWithEmailAndPassword(
      auth,
      email.trim(),
      password
    );
    const profile = await getUserProfile(user.uid);
    return profile ?? fallbackProfile(user);
  } catch (error) {
    throw toFriendlyError(error);
  }
}

export async function logout() {
  await signOut(auth);
}

export async function resetPassword(email) {
  try {
    await sendPasswordResetEmail(auth, email.trim());
  } catch (error) {
    throw toFriendlyError(error);
  }
}

// Changes the password of the logged-in user. Firebase wants the current password again first.
export async function changePassword(currentPassword, newPassword) {
  const user = auth.currentUser;
  if (!user?.email) throw new Error("Please log in again, then try once more.");
  try {
    await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, currentPassword));
    await updatePassword(user, newPassword);
  } catch (error) {
    if (error.code === "auth/invalid-credential" || error.code === "auth/wrong-password") {
      throw new Error("Your current password is incorrect.", { cause: error });
    }
    throw toFriendlyError(error);
  }
}

// Saves who can see "Seen" and "is typing" for this user. Returns the saved settings.
export async function updateChatPrivacy(uid, settings) {
  const privacy = normalizeChatPrivacy(settings);
  try {
    // merge: also works for older accounts whose profile document is missing
    await setDoc(doc(db, USERS_COLLECTION, uid), { chat_privacy: privacy }, { merge: true });
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage("Couldn't save that setting. Please try again.", error), { cause: error });
  }
  return privacy;
}

// Saves the fields a user can edit on the Edit profile page and returns the new profile.
// values: { name, city, bio, photo, removePhoto, photo_url }
//   photo        a new File to upload, or null to keep the current one
//   removePhoto  true to go back to initials
//   photo_url    the photo saved before this edit ("" if none)
export async function updateUserProfile(uid, values) {
  const oldPhotoUrl = values.photo_url ?? "";
  let photoUrl = oldPhotoUrl;
  if (values.photo) photoUrl = await uploadProfilePhoto(values.photo);
  else if (values.removePhoto) photoUrl = "";

  const changes = {
    name: values.name.trim(),
    city: values.city?.trim() ?? "",
    bio: values.bio?.trim() ?? "",
    photo_url: photoUrl,
  };
  try {
    // merge: also works for older accounts whose profile document is missing
    await setDoc(doc(db, USERS_COLLECTION, uid), changes, { merge: true });
    if (auth.currentUser?.uid === uid) {
      await updateProfile(auth.currentUser, {
        displayName: changes.name,
        photoURL: photoUrl || null,
      });
    }
  } catch (error) {
    console.error(error);
    if (values.photo) deletePhotoByUrl(photoUrl); // don't leave an unused upload behind
    throw new Error(PROFILE_SAVE_ERROR, { cause: error });
  }
  // The old photo isn't used anymore once it's replaced or removed
  if (photoUrl !== oldPhotoUrl) deletePhotoByUrl(oldPhotoUrl);

  const profile = await getUserProfile(uid).catch(() => null);
  return profile ?? { uid, ...changes };
}

// AuthContext uses this, so it never imports Firebase itself.
// Returns an unsubscribe function.
export function onAuthChange(callback) {
  return onAuthStateChanged(auth, async (user) => {
    if (registrationInProgress) return; // register() returns the profile itself
    if (!user) {
      callback(null);
      return;
    }
    try {
      const profile = await getUserProfile(user.uid);
      callback(profile ?? fallbackProfile(user));
    } catch {
      callback(fallbackProfile(user));
    }
  });
}