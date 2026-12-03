import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { CARS_FETCH_LIMIT } from "../constants/carFilters";
import { CAR_STATUS } from "../constants/carStatus";
import { deletePhotoByUrl, uploadCarPhoto } from "./photoService";
import { getSampleCars } from "./sampleCars";
import { friendlyMessage } from "../utils/errors";

const CARS_COLLECTION = "cars";
const LOAD_ERROR = "Couldn't load cars. Check your connection and try again.";
const ONE_LOAD_ERROR = "Couldn't load this listing. Please try again.";
const SAVE_ERROR = "Couldn't save the listing. Please try again.";
const DELETE_ERROR = "Couldn't delete the listing. Please try again.";
const STATUS_ERROR = "Couldn't update the status. Please try again.";

// Set VITE_USE_SAMPLE_CARS=true in .env to show sample cars instead of Firestore
// (useful until the Create listing form exists). Restart `npm run dev` after changing it.
const USE_SAMPLE_CARS = import.meta.env.VITE_USE_SAMPLE_CARS === "true";

function toDate(value) {
  return typeof value?.toDate === "function" ? value.toDate() : (value ?? null);
}

// Plain object with the document id and JS Dates (no Firestore types leak out)
function toCar(snapshot) {
  const data = snapshot.data();
  return {
    ...data,
    id: snapshot.id,
    available_from: toDate(data.available_from),
    created_at: toDate(data.created_at),
  };
}

// The fields an owner can type into the form. Nothing else can be edited.
// Firestore rejects `undefined`, so optional text falls back to "".
// photoUrl is worked out separately (see resolvePhotoUrl).
function toEditableFields(values, photoUrl) {
  return {
    model: values.model.trim(),
    price_per_day: Number(values.price_per_day),
    description: values.description?.trim() ?? "",
    car_type: values.car_type,
    transmission: values.transmission,
    fuel: values.fuel,
    seats: Number(values.seats),
    location: values.location,
    tag: values.tag?.trim() ?? "",
    photo_url: photoUrl,
  };
}

// A newly picked file is uploaded. Otherwise the saved link is kept.
async function resolvePhotoUrl(values) {
  if (values.photo) return uploadCarPhoto(values.photo);
  return values.photo_url?.trim() ?? "";
}

// v1: fetch all listings once; search, filters and sort run in the browser.
export async function getAllCars() {
  if (USE_SAMPLE_CARS) return getSampleCars();

  try {
    const snapshot = await getDocs(
      query(collection(db, CARS_COLLECTION), limit(CARS_FETCH_LIMIT)),
    );
    return snapshot.docs.map(toCar);
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(LOAD_ERROR, error), { cause: error });
  }
}

// Returns the car, or null if it doesn't exist.
export async function getCarById(carId) {
  if (USE_SAMPLE_CARS)
    return (await getSampleCars()).find((c) => c.id === carId) ?? null;

  try {
    const snapshot = await getDoc(doc(db, CARS_COLLECTION, carId));
    return snapshot.exists() ? toCar(snapshot) : null;
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(ONE_LOAD_ERROR, error), { cause: error });
  }
}

// One user's listings, newest first.
export async function getCarsByOwner(uid) {
  try {
    const snapshot = await getDocs(
      query(collection(db, CARS_COLLECTION), where("owner_id", "==", uid)),
    );
    return snapshot.docs
      .map(toCar)
      .sort(
        (a, b) =>
          (b.created_at?.getTime() ?? 0) - (a.created_at?.getTime() ?? 0),
      );
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(LOAD_ERROR, error), { cause: error });
  }
}

// owner: { uid, name }. Returns the new listing's id.
export async function createCar(values, owner) {
  const photoUrl = await resolvePhotoUrl(values);
  try {
    const ref = await addDoc(collection(db, CARS_COLLECTION), {
      ...toEditableFields(values, photoUrl),
      status: CAR_STATUS.AVAILABLE,
      available_from: null,
      owner_id: owner.uid,
      owner_name: owner.name,
      avg_rating: null,
      rating_count: 0,
      created_at: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    console.error(error);
    if (values.photo) deletePhotoByUrl(photoUrl); // don't leave an unused upload behind
    throw new Error(friendlyMessage(SAVE_ERROR, error), { cause: error });
  }
}

export async function updateCar(carId, values) {
  const photoUrl = await resolvePhotoUrl(values);
  try {
    await updateDoc(
      doc(db, CARS_COLLECTION, carId),
      toEditableFields(values, photoUrl),
    );
  } catch (error) {
    console.error(error);
    if (values.photo) deletePhotoByUrl(photoUrl);
    throw new Error(friendlyMessage(SAVE_ERROR, error), { cause: error });
  }
  // The old photo isn't used anymore once a new one is saved
  if (values.photo) deletePhotoByUrl(values.photo_url);
}

// availableFrom (a Date) is only kept while the car is rented.
export async function setCarStatus(carId, status, availableFrom = null) {
  const isRented = status === CAR_STATUS.RENTED;
  try {
    await updateDoc(doc(db, CARS_COLLECTION, carId), {
      status,
      available_from: isRented ? availableFrom : null,
    });
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(STATUS_ERROR, error), { cause: error });
  }
}

// photoUrl is optional: pass the car's photo_url to delete its file as well.
export async function deleteCar(carId, photoUrl) {
  try {
    await deleteDoc(doc(db, CARS_COLLECTION, carId));
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(DELETE_ERROR, error), { cause: error });
  }
  // The photo isn't needed anymore. Best effort: this never throws.
  await deletePhotoByUrl(photoUrl);
}