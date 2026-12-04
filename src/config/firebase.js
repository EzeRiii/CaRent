import { initializeApp } from "firebase/app";
import {
  browserLocalPersistence,
  browserSessionPersistence,
  indexedDBLocalPersistence,
  initializeAuth,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);

// initializeAuth instead of getAuth: getAuth also bundles the Google/Facebook pop-up sign-in
// code, which this app doesn't use. Same storage order as getAuth, so existing logins stay.
export const auth = initializeAuth(app, {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence],
});
export const db = getFirestore(app);

// Storage is only needed to upload or open a file, so it loads the first time that happens
// instead of with every page.
let storageModule;
export function loadStorage() {
  storageModule ??= import("firebase/storage").then(
    (mod) => ({ ...mod, storage: mod.getStorage(app) }),
    (error) => {
      storageModule = undefined; // let the next try load it again (e.g. after a dropped connection)
      throw error;
    },
  );
  return storageModule;
}